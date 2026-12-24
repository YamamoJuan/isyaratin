import React from "react";
import { HeroSection } from "@/components/landing/HeroSection";
import { WhyBisindoSection } from "@/components/landing/WhyBisindoSection";
import { HowItWorksSection } from "@/components/landing/HowItWorksSection";
import { LearningPreviewSection } from "@/components/landing/LearningPreviewSection";
import { CameraShowcaseSection } from "@/components/landing/CameraShowcaseSection";
import { FinalCtaSection } from "@/components/landing/FinalCtaSection";

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <WhyBisindoSection />
      <HowItWorksSection />
      <LearningPreviewSection />
      <CameraShowcaseSection />
      <FinalCtaSection />
    </>
  );
}
