import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle } from "lucide-react";

interface FinalCTASectionProps {
  onCtaClick: () => void;
}

const FinalCTASection = ({ onCtaClick }: FinalCTASectionProps) => {
  return (
    <section className="section-padding">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative bg-foreground rounded-3xl p-12 md:p-20 text-center overflow-hidden"
        >
          {/* Background decoration */}
          <div className="absolute top-0 right-0 w-64 h-64 bg-primary/10 rounded-full blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white/5 rounded-full blur-2xl pointer-events-none" />

          <div className="relative">
            <span className="inline-block bg-primary/20 text-primary text-sm font-semibold px-4 py-1.5 rounded-full mb-5">
              15 dias totalmente grátis
            </span>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-background leading-tight">
              Chega de bagunça<br className="hidden md:block" /> no atendimento.
            </h2>
            <p className="mt-4 text-xl text-background/70 max-w-lg mx-auto leading-relaxed">
              Transforme a gestão do seu restaurante hoje. Configure em minutos e comece a receber pedidos digitais.
            </p>

            <div className="mt-10 flex flex-col items-center gap-4">
              <Button variant="cta" size="xl" onClick={onCtaClick} className="gap-2 shadow-xl text-lg px-8">
                COMEÇAR TESTE GRÁTIS
                <ArrowRight className="h-5 w-5" />
              </Button>
              <div className="flex flex-wrap justify-center gap-4 text-sm text-background/60">
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-400" /> Sem cartão de crédito
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-400" /> Configuração imediata
                </span>
                <span className="flex items-center gap-1.5">
                  <CheckCircle className="h-4 w-4 text-emerald-400" /> Cancele quando quiser
                </span>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTASection;
