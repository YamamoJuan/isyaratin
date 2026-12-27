"use client";

import { useState } from "react";
import { ArrowRight, CircleCheck, CircleX } from "lucide-react";
import { SignMedia } from "@/components/ui/SignMedia";
import type { QuizAnswer, QuizOption, QuizQuestion, Verdict } from "@/lib/quiz/client";
import { cn } from "@/lib/utils";

interface Props {
  question: QuizQuestion;
  /** Null until something is chosen. Matching and ordering may be incomplete; see isComplete(). */
  answer: QuizAnswer | null;
  verdict: Verdict | null;
  onChange: (answer: QuizAnswer) => void;
}

export function isComplete({ kind, options }: QuizQuestion, answer: QuizAnswer | null): answer is QuizAnswer {
  if (answer === null) return false;
  if (kind === "matching" || kind === "ordering") return Object.keys(answer).length === options.length;
  return typeof answer === "string" && answer.trim() !== "";
}

const CHOICE =
  "rounded-2xl border-2 border-line bg-card font-semibold transition duration-200 enabled:active:scale-[0.98] enabled:hover:border-accent has-[:focus-visible]:outline has-[:focus-visible]:outline-[3px] has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent";

const Mark = ({ right }: { right: boolean }) =>
  right ? (
    <CircleCheck className="h-7 w-7 shrink-0 animate-pop text-good" role="img" aria-label="Jawaban benar" />
  ) : (
    <CircleX className="h-7 w-7 shrink-0 animate-pop text-bad" role="img" aria-label="Pilihanmu" />
  );

export function QuestionInput(props: Props) {
  switch (props.question.kind) {
    case "sign_choice":
    case "meaning_choice":
    case "true_false":
      return <Choice {...props} />;
    case "fill_blank":
      return <FillBlank {...props} />;
    case "matching":
      return <Matching {...props} />;
    case "ordering":
      return <Ordering {...props} />;
  }
}

function Choice({ question, answer, verdict, onChange }: Props) {
  const pictures = question.kind === "sign_choice";
  return (
    <div className={cn("grid gap-3", (pictures || question.kind === "true_false") && "grid-cols-2")}>
      {question.options.map((option) => {
        const chosen = option.id === answer;
        const right = verdict?.correct_answer === option.id;
        const wrong = verdict !== null && !right && chosen;
        return (
          <label
            key={option.id}
            className={cn(
              CHOICE,
              "relative flex cursor-pointer items-center overflow-hidden",
              !pictures && "min-h-14 justify-between gap-3 px-5 py-3",
              !verdict && "hover:border-accent active:scale-[0.98]",
              chosen && "border-accent bg-accent-soft",
              verdict && "cursor-default",
              right && "border-good bg-good-soft",
              wrong && "border-bad bg-bad-soft",
              verdict && !right && !wrong && "opacity-50"
            )}
          >
            <input
              type="radio"
              name="option"
              className="peer sr-only"
              checked={chosen}
              onChange={() => onChange(option.id)}
            />
            {pictures ? (
              <SignMedia
                poseId={option.pose_id}
                videoUrl={option.video_url}
                alt={option.description}
                className="aspect-square w-full rounded-none"
              />
            ) : (
              option.label
            )}
            {(right || wrong) && (
              <span className={cn(pictures && "absolute right-2 top-2 rounded-full bg-card p-0.5")}>
                <Mark right={right} />
              </span>
            )}
          </label>
        );
      })}
    </div>
  );
}

function FillBlank({ question, answer, verdict, onChange }: Props) {
  return (
    <div>
      <label htmlFor={question.id} className="font-semibold">
        Jawabanmu
      </label>
      <input
        id={question.id}
        value={typeof answer === "string" ? answer : ""}
        onChange={(event) => onChange(event.target.value)}
        autoComplete="off"
        autoCapitalize="off"
        maxLength={100}
        className={cn(
          "mt-2 h-14 w-full rounded-2xl border-2 border-line bg-card px-5 text-lg font-semibold",
          verdict && (verdict.is_correct ? "border-good bg-good-soft" : "border-bad bg-bad-soft")
        )}
      />
      {verdict && !verdict.is_correct && (
        <p className="mt-3">
          Jawaban benar: <strong>{String(verdict.correct_answer)}</strong>
        </p>
      )}
    </div>
  );
}

/** What stands for an option: its picture, or its text. */
function Face({ option }: { option: QuizOption }) {
  return option.pose_id || option.video_url ? (
    <SignMedia
      poseId={option.pose_id}
      videoUrl={option.video_url}
      alt={option.description}
      className="h-20 w-20 shrink-0 rounded-xl"
    />
  ) : (
    <span className="py-2 text-left">{option.label ?? option.description}</span>
  );
}

/** Choose a row, then its label. The next empty row is chosen by itself. */
function Matching({ question, answer, verdict, onChange }: Props) {
  const given = (answer ?? {}) as Record<string, string>;
  const right = verdict?.correct_answer as Record<string, string> | undefined;
  const [active, setActive] = useState(question.options[0].id);

  const assign = (label: string) => {
    // A label belongs to one row, so giving it away takes it from the row that had it.
    const next = Object.fromEntries(Object.entries(given).filter(([id, l]) => l !== label && id !== active));
    next[active] = label;
    onChange(next);
    const empty = question.options.find((o) => !next[o.id]);
    if (empty) setActive(empty.id);
  };

  return (
    <div>
      <ul className="space-y-3">
        {question.options.map((option, i) => {
          const good = right && given[option.id] === right[option.id];
          return (
            <li key={option.id}>
              <button
                type="button"
                aria-pressed={!verdict && active === option.id}
                aria-label={`Baris ${i + 1}: ${option.description || option.label}. ${given[option.id] ?? "Belum dipasangkan"}`}
                onClick={() => setActive(option.id)}
                className={cn(
                  CHOICE,
                  "flex w-full items-center gap-4 p-3",
                  !verdict && active === option.id && "border-accent bg-accent-soft",
                  verdict && (good ? "border-good bg-good-soft" : "border-bad bg-bad-soft")
                )}
              >
                <Face option={option} />
                <ArrowRight className="h-5 w-5 shrink-0 text-ink-soft" aria-hidden="true" />
                <span className="flex-1 text-left">
                  {given[option.id] ?? <span className="font-normal text-ink-soft">Pilih di bawah</span>}
                  {verdict && !good && <span className="block text-sm text-good">Benar: {right![option.id]}</span>}
                </span>
                {verdict && <Mark right={Boolean(good)} />}
              </button>
            </li>
          );
        })}
      </ul>
      {!verdict && (
        <div role="group" aria-label="Pilihan pasangan" className="mt-5 flex flex-wrap gap-2">
          {question.labels.map((label) => (
            <button
              key={label}
              type="button"
              onClick={() => assign(label)}
              className={cn(CHOICE, "min-h-12 px-4 py-2", Object.values(given).includes(label) && "opacity-50")}
            >
              {label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

/** Tap in the right order; tapping again takes an item back. */
function Ordering({ question, answer, verdict, onChange }: Props) {
  const given = (answer ?? []) as string[];
  const right = verdict?.correct_answer as string[] | undefined;
  return (
    <div>
      <p className="mb-3 text-ink-soft">Ketuk sesuai urutan. Ketuk lagi untuk membatalkan.</p>
      <ul className={cn("grid gap-3", question.options.some((o) => o.pose_id) && "grid-cols-2")}>
        {question.options.map((option) => {
          const place = given.indexOf(option.id) + 1;
          const good = right && right.indexOf(option.id) + 1 === place;
          return (
            <li key={option.id}>
              <button
                type="button"
                aria-pressed={place > 0}
                aria-label={`${option.label ?? option.description} ${place ? `Urutan ${place}` : "Belum dipilih"}`}
                onClick={() =>
                  onChange(place ? given.filter((id) => id !== option.id) : [...given, option.id])
                }
                className={cn(
                  CHOICE,
                  "flex w-full items-center gap-2 p-3",
                  place > 0 && !verdict && "border-accent bg-accent-soft",
                  verdict && (good ? "border-good bg-good-soft" : "border-bad bg-bad-soft")
                )}
              >
                <span className="flex shrink-0 flex-col items-center gap-1">
                  <span
                    className={cn(
                      "flex h-9 w-9 items-center justify-center rounded-full border-2 border-line tabular-nums",
                      place > 0 && "border-accent bg-accent text-white"
                    )}
                  >
                    {place || ""}
                  </span>
                  {verdict && !good && (
                    <span className="whitespace-nowrap text-sm text-good">ke-{right!.indexOf(option.id) + 1}</span>
                  )}
                </span>
                <Face option={option} />
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
