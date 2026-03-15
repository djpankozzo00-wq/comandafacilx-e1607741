import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";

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
          className="bg-foreground rounded-3xl p-12 md:p-20 text-center"
        >
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-background">
            Chega de bagunça no atendimento.
          </h2>
          <p className="mt-4 text-xl text-background/70">
            Transforme a gestão do seu restaurante hoje.
          </p>
          <div className="mt-10">
            <Button variant="cta" size="xl" onClick={onCtaClick}>
              COMEÇAR TESTE GRÁTIS
            </Button>
          </div>
          <p className="mt-4 text-sm text-background/50">
            Teste sem compromisso.
          </p>
        </motion.div>
      </div>
    </section>
  );
};

export default FinalCTASection;
