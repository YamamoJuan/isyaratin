"use client";

import { useState } from "react";
import { HandScene } from "@/components/3d/HandScene";
import { AnswerTrack } from "@/components/quiz/ScoreSummary";
import { Notice, Unverified } from "@/components/ui/feedback";
import { SignMedia } from "@/components/ui/SignMedia";
import { Stage } from "@/components/ui/Stage";
import { StepHeading } from "@/components/ui/StepHeading";
import { getHandPose } from "@/lib/data/handPoses";
import type { LessonContentBlock } from "@/types/lms";
import { cn } from "@/lib/utils";

const TYPES = ["gesture_3d", "video_embed", "text", "true_false", "matching", "practice"];

/** The parts of a lesson this app can show. */
export const stepsOf = (contents: LessonContentBlock[]) => contents.filter((c) => TYPES.includes(c.content_type));

/** Steps with a question; the others can be passed right away. */
export const needsAnswer = (step: LessonContentBlock) => ["true_false", "matching"].includes(step.content_type);

interface Props {
  step: LessonContentBlock;
  onAnswered: () => void;
}

export function LessonStep(props: Props) {
  return (
    <>
      <Step {...props} />
      {props.step.content_type !== "gesture_3d" && (
        <Unverified what="Materi contoh" className="mx-auto mt-6 max-w-xl" />
      )}
    </>
  );
}

function Step({ step, onAnswered }: Props) {
  const { payload } = step;
  const source = payload.source as { label: string; url: string } | undefined;
  switch (step.content_type) {
    case "gesture_3d":
      return (
        <div className="grid gap-5 md:grid-cols-[3fr_2fr] md:items-center md:gap-10">
          <Stage className="h-[44dvh] min-h-60 md:h-[60dvh]">
            {/* The accent only colours the fingers; the pose itself is unchanged. */}
            <HandScene pose={{ ...getHandPose(String(payload.poseId)), accentColor: "cobalt" }} cameraPreset="front" />
          </Stage>
          {/* Only the words are new per step: a new 3D scene each time would load slowly. */}
          <div key={step.id} className="animate-rise">
            <StepHeading className="text-title">
              {step.title}
            </StepHeading>
            <p className="mt-2 text-lg">{String(payload.body)}</p>
            <Unverified className="mt-4" />
          </div>
        </div>
      );
    case "video_embed":
      return (
        <div key={step.id} className="mx-auto max-w-2xl animate-rise">
          <SignMedia poseId={payload.poseId ? String(payload.poseId) : null} videoUrl={String(payload.url)} alt={step.title} controls className="aspect-video" />
          <StepHeading key={step.id} className="mt-5 text-title">
            {step.title}
          </StepHeading>
          {payload.body != null && <p className="mt-2 text-lg">{String(payload.body)}</p>}
        </div>
      );
    case "text":
      return (
        <div key={step.id} className="mx-auto max-w-xl pt-6 sm:pt-12 animate-rise">
          <StepHeading key={step.id} className="text-title">
            {step.title}
          </StepHeading>
          <p className="mt-4 text-lg leading-8">{String(payload.body)}</p>
          {source && (
            <p className="mt-6 text-sm">
              Sumber:{" "}
              <a href={source.url} target="_blank" rel="noreferrer" className="font-semibold text-primary underline">
                {source.label}
              </a>
            </p>
          )}
        </div>
      );
    case "practice":
      return (
        <div key={step.id} className="mx-auto max-w-xl pt-6 sm:pt-12 animate-rise">
          <StepHeading key={step.id} className="text-title">
            {step.title}
          </StepHeading>
          <ol className="mt-5 list-decimal space-y-4 pl-6 text-lg marker:font-bold marker:text-primary">
            {(payload.checklist as string[]).map((item) => (
              <li key={item} className="pl-2">
                {item}
              </li>
            ))}
          </ol>
        </div>
      );
    case "true_false":
      return <TrueFalse key={step.id} step={step} onAnswered={onAnswered} />;
    case "matching":
      return <Matching key={step.id} step={step} onAnswered={onAnswered} />;
    default:
      return null;
  }
}

const choice =
  "min-h-14 w-full rounded-xl border-2 border-line bg-card px-5 py-3 text-left font-semibold transition enabled:active:scale-[0.98] enabled:hover:border-accent";

function TrueFalse({ step, onAnswered }: Props) {
  const { statement, correctAnswer, explanation } = step.payload as {
    statement: string;
    correctAnswer: boolean;
    explanation: string;
  };
  const [chosen, setChosen] = useState<boolean | null>(null);
  return (
    <div className="mx-auto max-w-xl animate-rise pt-6 sm:pt-12">
      <p className="text-ink-soft">Benar atau salah?</p>
      <StepHeading className="mt-1 text-title">{statement}</StepHeading>
      <div className="mt-6 grid grid-cols-2 gap-3">
        {[true, false].map((value) => (
          <button
            key={String(value)}
            type="button"
            disabled={chosen !== null}
            aria-pressed={chosen === value}
            onClick={() => {
              setChosen(value);
              onAnswered();
            }}
            className={cn(
              choice,
              "text-center",
              chosen !== null && value === correctAnswer && "border-good bg-good-soft",
              chosen === value && value !== correctAnswer && "border-bad bg-bad-soft"
            )}
          >
            {value ? "Benar" : "Salah"}
          </button>
        ))}
      </div>
      <div role="status" className="mt-5">
        {chosen !== null && (
          <Notice tone={chosen === correctAnswer ? "good" : "bad"} className="animate-rise text-base">
            <strong>{chosen === correctAnswer ? "Tepat." : "Belum tepat."}</strong> {explanation}
          </Notice>
        )}
      </div>
    </div>
  );
}

/** One situation at a time; the matching answer moves on to the next. */
function Matching({ step, onAnswered }: Props) {
  const pairs = step.payload.pairs as { left: string; right: string }[];
  const [solved, setSolved] = useState(0);
  const [wrong, setWrong] = useState<string[]>([]);
  const options = pairs.map((pair) => pair.right).sort((a, b) => a.localeCompare(b));
  const pair = pairs[solved];

  if (!pair) {
    return (
      <div className="mx-auto max-w-xl pt-6 sm:pt-12">
        <StepHeading key="done" className="text-title">
          Semua cocok
        </StepHeading>
        <dl className="mt-5 divide-y divide-line">
          {pairs.map(({ left, right }) => (
            <div key={left} className="py-4">
              <dt className="font-bold">{left}</dt>
              <dd className="text-ink-soft">{right}</dd>
            </div>
          ))}
        </dl>
      </div>
    );
  }
  return (
    <div className="mx-auto max-w-xl pt-6 sm:pt-12">
      <p className="flex justify-between gap-3 text-ink-soft">
        <span>{step.title}</span>
        <span className="shrink-0 tabular-nums">
          {solved} / {pairs.length}
        </span>
      </p>
      <AnswerTrack results={pairs.slice(0, solved).map(() => true)} total={pairs.length} className="mt-2" />
      <StepHeading key={solved} className="mt-4 animate-rise text-title">
        {pair.left}
      </StepHeading>
      <div className="mt-6 space-y-3">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            disabled={wrong.includes(option)}
            onClick={() => {
              if (option !== pair.right) return setWrong([...wrong, option]);
              setWrong([]);
              setSolved(solved + 1);
              if (solved === pairs.length - 1) onAnswered();
            }}
            className={cn(choice, wrong.includes(option) && "border-bad bg-bad-soft")}
          >
            {option}
          </button>
        ))}
      </div>
      <p role="status" className="mt-4 text-sm font-semibold text-bad">
        {wrong.length > 0 && "Belum cocok. Pilih yang lain."}
      </p>
    </div>
  );
}
