import { motion } from "framer-motion";
import { CheckCircle } from "lucide-react";
import TableGrid from "./TableGrid";

const HowItWorksSection = () => {
  return (
    <section id="como-funciona" className="section-padding">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-4 py-1.5 rounded-full mb-5 tracking-wider uppercase">
              Painel de controle
            </span>
            <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground tracking-tight">
              Controle visual de{" "}
              <span className="text-primary">todas as mesas</span>
            </h2>
            <p className="mt-4 text-base text-muted-foreground leading-relaxed max-w-md">
              Interface inteligente que mostra tudo acontecendo no seu restaurante em tempo real.
            </p>

            <div className="mt-8 space-y-3">
              {[
                { color: "bg-emerald-500", status: "Verde — Mesa Livre", desc: "Pronta para novos clientes." },
                { color: "bg-amber-400", status: "Amarelo — Mesa Ocupada", desc: "Clientes consumindo." },
                { color: "bg-primary", status: "Vermelho — Conta Aberta", desc: "Pedidos ativos." },
              ].map((item) => (
                <div key={item.status} className="flex items-center gap-3 p-3 rounded-xl bg-muted/40 border border-border/50">
                  <span className={`w-3.5 h-3.5 rounded-full ${item.color} flex-shrink-0 shadow-sm`} />
                  <span className="text-foreground font-medium text-sm">{item.status}</span>
                  <span className="text-muted-foreground text-xs hidden sm:inline">— {item.desc}</span>
                </div>
              ))}
            </div>

            <div className="mt-8 p-5 rounded-2xl bg-muted/30 border border-border">
              <p className="font-heading font-semibold text-foreground text-sm mb-3">Com apenas um olhar você sabe:</p>
              <div className="space-y-2">
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" /> Quais mesas estão livres
                </p>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" /> Quais estão consumindo
                </p>
                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                  <CheckCircle className="h-4 w-4 text-emerald-500 flex-shrink-0" /> Qual o valor parcial da conta
                </p>
              </div>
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
