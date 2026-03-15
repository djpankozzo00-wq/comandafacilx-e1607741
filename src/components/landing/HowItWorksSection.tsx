import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";
import TableGrid from "./TableGrid";

const HowItWorksSection = () => {
  return (
    <section id="como-funciona" className="section-padding">
      <div className="container mx-auto px-4">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
              Controle visual de <span className="text-primary">todas as mesas</span>
            </h2>
            <p className="mt-4 text-lg text-muted-foreground">
              Interface inteligente que mostra tudo acontecendo no seu restaurante em tempo real.
            </p>

            <div className="mt-8 space-y-4">
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded-full bg-success" />
                <span className="text-foreground font-medium">Verde — Mesa Livre</span>
                <span className="text-muted-foreground text-sm">Pronta para novos clientes.</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded-full bg-warning" />
                <span className="text-foreground font-medium">Amarelo — Mesa Ocupada</span>
                <span className="text-muted-foreground text-sm">Clientes consumindo.</span>
              </div>
              <div className="flex items-center gap-3">
                <span className="w-4 h-4 rounded-full bg-primary" />
                <span className="text-foreground font-medium">Vermelho — Conta Aberta</span>
                <span className="text-muted-foreground text-sm">Pedidos ativos.</span>
              </div>
            </div>

            <div className="mt-8 space-y-2 text-foreground">
              <p className="font-heading font-medium">Com apenas um olhar você sabe:</p>
              <p className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-success" /> Quais mesas estão livres</p>
              <p className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-success" /> Quais estão consumindo</p>
              <p className="flex items-center gap-2 text-sm"><CheckCircle className="h-4 w-4 text-success" /> Qual o valor parcial da conta</p>
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <TableGrid />
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HowItWorksSection;
