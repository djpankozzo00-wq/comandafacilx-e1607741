import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed } from "lucide-react";

interface StickyHeaderProps {
  onCtaClick: () => void;
}

const StickyHeader = ({ onCtaClick }: StickyHeaderProps) => {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <header
      className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
        scrolled ? "bg-background/95 backdrop-blur-md shadow-card" : "bg-transparent"
      }`}
    >
      <div className="container mx-auto flex items-center justify-between h-16 px-4">
        <div className="flex items-center gap-2">
          <UtensilsCrossed className="h-6 w-6 text-primary" />
          <span className="font-heading font-bold text-lg text-foreground">ComandaFácil</span>
        </div>
        <nav className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground">
          <a href="#beneficios" className="hover:text-foreground transition-colors">Benefícios</a>
          <a href="#como-funciona" className="hover:text-foreground transition-colors">Como Funciona</a>
          <a href="#dispositivos" className="hover:text-foreground transition-colors">Dispositivos</a>
          <a href="#resultados" className="hover:text-foreground transition-colors">Resultados</a>
        </nav>
        <Button variant="cta" size="sm" onClick={onCtaClick}>
          TESTE GRÁTIS
        </Button>
      </div>
    </header>
  );
};

export default StickyHeader;
