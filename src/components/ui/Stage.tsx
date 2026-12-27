import Image from "next/image";
import { cn } from "@/lib/utils";
import { getHandPose } from "@/lib/data/handPoses";

/** The yellow backdrop. Every hand stands on one, and nothing else does. */
export function Stage({ className, ...props }: React.ComponentProps<"div">) {
  return <div className={cn("relative overflow-hidden rounded-3xl bg-stage", className)} {...props} />;
}

/** A photo of the 3D model. The text describes the fingers, because their meaning is not verified. */
export function HandImage({
  poseId,
  className,
  alt,
  priority,
}: {
  poseId: string;
  className?: string;
  alt?: string;
  /** For a hand that is visible as soon as the page opens. */
  priority?: boolean;
}) {
  const pose = getHandPose(poseId);
  return (
    <Image
      src={`/poses/${pose.id}.webp`}
      width={480}
      height={480}
      priority={priority}
      alt={alt ?? pose.shortNote}
      className={cn("h-full w-full origin-bottom scale-110 object-contain object-bottom", className)}
    />
  );
}
