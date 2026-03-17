import { UtensilsCrossed } from "lucide-react";

interface FooterProps {
  onLogoClick?: () => void;
}

const Footer = ({ onLogoClick }: FooterProps) => {
  return (
    <footer className="border-t border-border py-12">
      <div className="container mx-auto px-4">
        <div className="flex flex-col items-center text-center">
          <button
            onClick={onLogoClick}
            className="flex items-center gap-2 mb-4 select-none"
          >
            <UtensilsCrossed className="h-5 w-5 text-primary" />
            <span className="font-heading font-bold text-foreground">ComandaFácil</span>
          </button>
          <p className="text-sm text-muted-foreground">
            Comanda Eletrônica Inteligente para restaurantes modernos.
          </p>
        </div>
        <div className="mt-10 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © 2026 ComandaFácil. Todos os direitos reservados.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
