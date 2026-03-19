import { useState, useRef } from "react";
import { useNavigate } from "react-router-dom";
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
import AdminAccessDialog from "@/components/landing/AdminAccessDialog";
import ShowcaseSection from "@/components/landing/ShowcaseSection";

const Index = () => {
  const [setupOpen, setSetupOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const navigate = useNavigate();

  const openSetup = () => setSetupOpen(true);

  // Hidden admin access: 5 clicks on footer logo within 4 seconds
  const clickCountRef = useRef(0);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleHiddenClick = () => {
    clickCountRef.current += 1;

    if (timerRef.current) clearTimeout(timerRef.current);

    if (clickCountRef.current >= 5) {
      clickCountRef.current = 0;
      setAdminOpen(true);
      return;
    }

    timerRef.current = setTimeout(() => {
      clickCountRef.current = 0;
    }, 4000);
  };

  return (
    <div className="min-h-screen bg-background">
      <StickyHeader onCtaClick={openSetup} />
      <HeroSection onCtaClick={openSetup} />
      <BenefitsSection />
      <ShowcaseSection />
      <HowItWorksSection />
      <DevicesSection />
      <ResultsSection />
      <SocialProofSection />
      <FinalCTASection onCtaClick={openSetup} />
      <Footer onLogoClick={handleHiddenClick} />
      <SetupDialog open={setupOpen} onOpenChange={setSetupOpen} />
      <AdminAccessDialog open={adminOpen} onOpenChange={setAdminOpen} />
    </div>
  );
};

export default Index;
