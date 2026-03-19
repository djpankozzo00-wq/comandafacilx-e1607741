import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { ArrowRight, CheckCircle, Zap } from "lucide-react";

interface FinalCTASectionProps {
  onCtaClick: () => void;
}

const FinalCTASection = ({ onCtaClick }: FinalCTASectionProps) => {
  return (
    <section className="section-padding">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="relative rounded-3xl overflow-hidden"
          style={{
            background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 50%, #0f3460 100%)",
          }}
        >
          <div className="absolute top-0 right-0 w-72 h-72 bg-primary/20 rounded-full blur-[80px] pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-56 h-56 bg-blue-500/10 rounded-full blur-[60px] pointer-events-none" />
          <div className="absolute top-1/2 left-1/4 w-32 h-32 bg-primary/10 rounded-full blur-[40px] pointer-events-none" />

          <div className="relative px-8 py-16 md:px-20 md:py-24 text-center">
            <div className="inline-flex items-center gap-2 bg-primary/20 text-primary border border-primary/30 text-xs font-bold px-4 py-1.5 rounded-full mb-6 tracking-wider uppercase">
              <Zap className="h-3.5 w-3.5" />
              15 dias totalmente grátis
            </div>
            <h2 className="text-3xl md:text-5xl font-heading font-bold text-white leading-tight tracking-tight">
              Chega de bagunça<br className="hidden md:block" /> no atendimento.
            </h2>
            <p className="mt-5 text-lg text-white/60 max-w-lg mx-auto leading-relaxed">
              Transforme a gestão do seu restaurante hoje. Configure em minutos e comece a receber pedidos digitais.
            </p>

            <div className="mt-10 flex flex-col items-center gap-5">
              <Button
                variant="cta"
                size="xl"
                onClick={onCtaClick}
                className="gap-2 shadow-2xl hover:shadow-primary/30 transition-shadow text-lg px-10"
              >
                COMEÇAR TESTE GRÁTIS
                <ArrowRight className="h-5 w-5" />
              </Button>
              <div className="flex flex-wrap justify-center gap-5 text-sm text-white/50">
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
