import { useState } from "react";
import StickyHeader from "@/components/landing/StickyHeader";
import HeroSection from "@/components/landing/HeroSection";
import BenefitsSection from "@/components/landing/BenefitsSection";
import HowItWorksSection from "@/components/landing/HowItWorksSection";
import DevicesSection from "@/components/landing/DevicesSection";
import ResultsSection from "@/components/landing/ResultsSection";
import SocialProofSection from "@/components/landing/SocialProofSection";
import FinalCTASection from "@/components/landing/FinalCTASection";
import Footer from "@/components/landing/Footer";
import SetupDialog from "@/components/landing/SetupDialog";

const Index = () => {
  const [setupOpen, setSetupOpen] = useState(false);

  const openSetup = () => setSetupOpen(true);

  return (
    <div className="min-h-screen bg-background">
      <StickyHeader onCtaClick={openSetup} />
      <HeroSection onCtaClick={openSetup} />
      <BenefitsSection />
      <HowItWorksSection />
      <DevicesSection />
      <ResultsSection />
      <SocialProofSection />
      <FinalCTASection onCtaClick={openSetup} />
      <Footer />
      <SetupDialog open={setupOpen} onOpenChange={setSetupOpen} />
    </div>
  );
};

export default Index;
