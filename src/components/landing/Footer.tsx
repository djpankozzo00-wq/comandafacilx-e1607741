import { UtensilsCrossed } from "lucide-react";

interface FooterProps {
  onLogoClick?: () => void;
}

const Footer = ({ onLogoClick }: FooterProps) => {
  return (
    <footer className="border-t border-border bg-secondary/50">
      <div className="container mx-auto px-4 py-12">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <button
            onClick={onLogoClick}
            className="flex items-center gap-2 select-none group"
          >
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <UtensilsCrossed className="h-4 w-4 text-white" />
            </div>
            <span className="font-heading font-bold text-foreground">
              Comanda<span className="text-primary">Fácil</span>
            </span>
          </button>

          <p className="text-sm text-muted-foreground text-center">
            Comanda Eletrônica Inteligente para restaurantes modernos.
          </p>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            Sistema online
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © 2026 ComandaFácil. Todos os direitos reservados.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
