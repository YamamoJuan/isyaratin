import { Notice } from "@/components/ui/feedback";

/** What the camera check is worth, wherever it is used for practice. */
export function PracticeNote() {
  return (
    <Notice role="note" className="mt-3">
      Bentuk jarimu dibandingkan dengan video tim kami. Pemeriksaan ini belum diverifikasi guru BISINDO, bisa keliru, dan
      tidak memberi XP. Video dan titik tanganmu tetap di perangkat ini.
    </Notice>
  );
}
