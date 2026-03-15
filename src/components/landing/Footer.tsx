import { UtensilsCrossed } from "lucide-react";

interface FooterProps {
  onLogoClick?: () => void;
}

const Footer = ({ onLogoClick }: FooterProps) => {
  return (
    <footer className="border-t border-border py-12">
      <div className="container mx-auto px-4">
        <div className="grid md:grid-cols-3 gap-8">
          <div>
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
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4">Links</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">Início</a>
              <a href="#beneficios" className="hover:text-foreground transition-colors">Funcionalidades</a>
              <a href="#resultados" className="hover:text-foreground transition-colors">Planos</a>
              <a href="#" className="hover:text-foreground transition-colors">Contato</a>
            </nav>
          </div>
          <div>
            <h4 className="font-heading font-semibold text-foreground mb-4">Redes Sociais</h4>
            <nav className="flex flex-col gap-2 text-sm text-muted-foreground">
              <a href="#" className="hover:text-foreground transition-colors">📱 Instagram</a>
              <a href="#" className="hover:text-foreground transition-colors">📘 Facebook</a>
              <a href="#" className="hover:text-foreground transition-colors">💬 WhatsApp</a>
            </nav>
          </div>
        </div>
        <div className="mt-10 pt-6 border-t border-border text-center text-xs text-muted-foreground">
          © 2026 ComandaFácil. Todos os direitos reservados.
        </div>
      </div>
    </footer>
  );
};

export default Footer;
