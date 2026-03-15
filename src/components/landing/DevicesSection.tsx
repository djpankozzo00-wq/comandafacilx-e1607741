import { motion } from "framer-motion";
import { Smartphone, Tablet, CreditCard, Monitor } from "lucide-react";

const devices = [
  { icon: Smartphone, title: "Smartphones", desc: "Garçons podem lançar pedidos direto da mesa." },
  { icon: Tablet, title: "Tablets", desc: "Ideal para balcões e atendimento rápido." },
  { icon: CreditCard, title: "Smart POS", desc: "Receba pagamentos e gerencie pedidos no mesmo aparelho." },
  { icon: Monitor, title: "Computadores", desc: "Painel completo para administração." },
];

const DevicesSection = () => {
  return (
    <section id="dispositivos" className="section-padding section-alt">
      <div className="container mx-auto px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Funciona em <span className="text-primary">qualquer dispositivo</span>
          </h2>
          <p className="mt-4 text-lg text-muted-foreground max-w-2xl mx-auto">
            Seu restaurante não precisa investir em equipamentos caros.
          </p>
        </motion.div>

        <div className="mt-16 grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {devices.map((d, i) => (
            <motion.div
              key={d.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-card rounded-2xl p-8 shadow-card hover:shadow-card-hover transition-shadow duration-300"
            >
              <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5">
                <d.icon className="h-8 w-8 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-foreground mb-2">{d.title}</h3>
              <p className="text-muted-foreground text-sm">{d.desc}</p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-10 text-muted-foreground font-medium"
        >
          Comece usando os dispositivos que você <span className="text-primary font-bold">já tem</span> no restaurante.
        </motion.p>
      </div>
    </section>
  );
};

export default DevicesSection;
