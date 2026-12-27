import { HandImage } from "@/components/ui/Stage";
import type { HandPose } from "@/types";

/** A photo of the same pose while the 3D model loads, or for good when it cannot run. */
export function HandFallback({ pose, reason = "loading" }: { pose: HandPose; reason?: "loading" | "unavailable" }) {
  return (
    <div className="flex h-full w-full flex-col pt-4">
      <p role="status" className="px-4 text-center text-sm">
        {reason === "loading" ? "Memuat model 3D…" : "Model 3D tidak bisa dibuka di perangkat ini."}
      </p>
      <HandImage poseId={pose.id} priority className="min-h-0 flex-1 scale-100" />
    </div>
  );
}
