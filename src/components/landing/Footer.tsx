import { UtensilsCrossed, Instagram, MessageCircle } from "lucide-react";

interface FooterProps {
  onLogoClick?: () => void;
}

const Footer = ({ onLogoClick }: FooterProps) => {
  return (
    <footer className="border-t border-border bg-foreground/[0.02]">
      <div className="container mx-auto px-6 py-14">
        <div className="grid md:grid-cols-3 gap-10 mb-10">
          <div>
            <button
              onClick={onLogoClick}
              className="flex items-center gap-2.5 select-none mb-4"
            >
              <div className="w-9 h-9 rounded-xl bg-primary flex items-center justify-center shadow-md">
                <UtensilsCrossed className="h-4.5 w-4.5 text-white" />
              </div>
              <span className="font-heading font-bold text-[1.1rem] tracking-tight text-foreground">
                Comanda<span className="text-primary">Fácil</span>
              </span>
            </button>
            <p className="text-sm text-muted-foreground leading-relaxed max-w-xs">
              Comanda Eletrônica Inteligente para restaurantes modernos que querem crescer.
            </p>
          </div>

          <div>
            <p className="font-heading font-semibold text-foreground text-sm mb-4">Navegação</p>
            <ul className="space-y-2.5">
              {[
                { href: "#beneficios", label: "Benefícios" },
                { href: "#como-funciona", label: "Como Funciona" },
                { href: "#resultados", label: "Resultados" },
                { href: "#depoimentos", label: "Depoimentos" },
              ].map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="font-heading font-semibold text-foreground text-sm mb-4">Contato</p>
            <div className="space-y-3">
              <a
                href="https://wa.me/5577920049252"
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 text-sm text-muted-foreground hover:text-[#25D366] transition-colors"
              >
                <MessageCircle className="h-4 w-4" />
                WhatsApp — Suporte
              </a>
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Sistema online 24/7
              </div>
            </div>
          </div>
        </div>

        <div className="pt-7 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-muted-foreground">
          <span>© 2026 ComandaFácil. Todos os direitos reservados.</span>
          <span>Feito para restaurantes brasileiros 🇧🇷</span>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
