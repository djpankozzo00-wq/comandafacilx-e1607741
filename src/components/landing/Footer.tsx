import { UtensilsCrossed } from "lucide-react";

interface FooterProps {
  onLogoClick?: () => void;
}

const Footer = ({ onLogoClick }: FooterProps) => {
  return (
    <footer className="border-t border-border bg-foreground/[0.02]">
      <div className="container mx-auto px-6 py-14">
        <div className="mb-10 flex flex-col items-center text-center">
          <button
            onClick={onLogoClick}
            className="mb-4 flex items-center justify-center gap-2.5 select-none"
          >
            <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md">
              <UtensilsCrossed className="h-4.5 w-4.5 text-white" />
            </div>
            <span className="font-heading font-bold text-[1.1rem] tracking-tight text-foreground">
              Comanda<span className="text-primary">Fácil</span>
            </span>
          </button>
          <p className="mx-auto max-w-xs text-sm text-muted-foreground leading-relaxed">
            Comanda Eletrônica Inteligente para restaurantes modernos que querem crescer.
          </p>
        </div>

        <div className="pt-7 border-t border-border flex flex-col sm:flex-row items-center justify-center gap-3 text-center text-xs text-muted-foreground">
          <span>© 2026 ComandaFácil. Todos os direitos reservados.</span>
          <span>Feito para restaurantes brasileiros 🇧🇷</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
