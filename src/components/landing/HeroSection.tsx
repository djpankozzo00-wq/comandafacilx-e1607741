import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CheckCircle, TrendingUp, BarChart3, Zap } from "lucide-react";
import heroDashboard from "@/assets/hero-dashboard.png";

interface HeroSectionProps {
  onCtaClick: () => void;
}

const HeroSection = ({ onCtaClick }: HeroSectionProps) => {
  return (
    <section className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-extrabold leading-tight text-foreground">
              Sua Gestão na{" "}
              <span className="text-primary">Palma da Mão</span>
            </h1>
            <p className="mt-2 text-xl md:text-2xl font-heading font-medium text-muted-foreground">
              Rápida, Simples e em Tempo Real
            </p>
            <p className="mt-6 text-lg text-muted-foreground max-w-lg">
              Elimine erros de pedidos, agilize o fechamento de contas e aumente o faturamento do seu restaurante com nossa Comanda Eletrônica Inteligente.
            </p>

            <div className="mt-6 flex flex-col gap-2">
              <div className="flex items-center gap-2 text-foreground">
                <TrendingUp className="h-5 w-5 text-primary" />
                <span>Mais agilidade no atendimento</span>
              </div>
              <div className="flex items-center gap-2 text-foreground">
                <BarChart3 className="h-5 w-5 text-primary" />
                <span>Controle total do seu restaurante</span>
              </div>
              <div className="flex items-center gap-2 text-foreground">
                <Zap className="h-5 w-5 text-primary" />
                <span>Tudo em tempo real</span>
              </div>
            </div>

            <div className="mt-8">
              <Button variant="cta" size="xl" onClick={onCtaClick}>
                TESTE GRÁTIS AGORA
              </Button>
              <p className="mt-3 text-sm text-muted-foreground">
                Sem cartão de crédito • Ativação imediata
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-4 text-sm text-muted-foreground">
              <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-success" /> Configuração em poucos minutos</span>
              <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-success" /> Funciona em qualquer dispositivo</span>
              <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-success" /> Suporte rápido</span>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative"
          >
            <div className="rounded-2xl overflow-hidden shadow-card-hover">
              <img
                src={heroDashboard}
                alt="Dashboard do sistema de comanda eletrônica mostrando grade de mesas"
                className="w-full h-auto"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
