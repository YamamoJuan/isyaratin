import { LearningProvider } from "@/lib/context/LearningContext";

export default function LearnLayout({ children }: { children: React.ReactNode }) {
  return <LearningProvider>{children}</LearningProvider>;
}
