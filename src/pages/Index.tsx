import { useState } from "react";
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

const Index = () => {
  const [setupOpen, setSetupOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const navigate = useNavigate();

  const openSetup = () => setSetupOpen(true);

  // Hidden admin access: triple-click on footer logo
  const [clickCount, setClickCount] = useState(0);
  const handleHiddenClick = () => {
    const newCount = clickCount + 1;
    setClickCount(newCount);
    if (newCount >= 5) {
      setClickCount(0);
      setAdminOpen(true);
    }
    // Reset after 2 seconds
    setTimeout(() => setClickCount(0), 2000);
  };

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
      <Footer onLogoClick={handleHiddenClick} />
      <SetupDialog open={setupOpen} onOpenChange={setSetupOpen} />
      <AdminAccessDialog open={adminOpen} onOpenChange={setAdminOpen} />
    </div>
  );
};

export default Index;
