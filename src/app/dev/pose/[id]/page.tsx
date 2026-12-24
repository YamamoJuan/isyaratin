import { notFound } from "next/navigation";
import { HandScene } from "@/components/3d/HandScene";
import { HAND_POSES } from "@/lib/data/handPoses";

/** Photographed by scripts/render-poses.mjs. Does not exist in production. */
export default async function PosePage({ params }: { params: Promise<{ id: string }> }) {
  const pose = HAND_POSES[(await params).id];
  if (process.env.NODE_ENV === "production" || !pose) notFound();
  return (
    <div className="fixed inset-0 z-[100]" id="pose">
      <HandScene pose={{ ...pose, accentColor: "cobalt" }} interactive={false} cameraPreset="front" handScale={0.98} />
    </div>
  );
}
