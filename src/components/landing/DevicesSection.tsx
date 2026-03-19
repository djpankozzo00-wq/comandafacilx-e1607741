import { motion } from "framer-motion";
import { Smartphone, Tablet, CreditCard, Monitor } from "lucide-react";

const devices = [
  { icon: Smartphone, title: "Smartphones", desc: "Garçons podem lançar pedidos direto da mesa sem sair do lugar.", color: "text-blue-600", bg: "bg-blue-50" },
  { icon: Tablet, title: "Tablets", desc: "Ideal para balcões e atendimento rápido com tela maior.", color: "text-violet-600", bg: "bg-violet-50" },
  { icon: CreditCard, title: "Smart POS", desc: "Receba pagamentos e gerencie pedidos no mesmo aparelho.", color: "text-emerald-600", bg: "bg-emerald-50" },
  { icon: Monitor, title: "Computadores", desc: "Painel completo para administração e visão geral.", color: "text-amber-600", bg: "bg-amber-50" },
];

const DevicesSection = () => {
  return (
    <section id="dispositivos" className="section-padding section-alt">
      <div className="container mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-4 py-1.5 rounded-full mb-4 tracking-wider uppercase">
            Compatibilidade total
          </span>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground tracking-tight mt-2">
            Funciona em{" "}
            <span className="text-primary">qualquer dispositivo</span>
          </h2>
          <p className="mt-4 text-base text-muted-foreground max-w-xl mx-auto leading-relaxed">
            Seu restaurante não precisa investir em equipamentos caros. Use o que já tem.
          </p>
        </motion.div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {devices.map((d, i) => (
            <motion.div
              key={d.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -4 }}
              className="bg-white rounded-2xl p-7 border border-border hover:shadow-md transition-all duration-300"
            >
              <div className={`w-14 h-14 rounded-2xl ${d.bg} flex items-center justify-center mx-auto mb-5`}>
                <d.icon className={`h-7 w-7 ${d.color}`} />
              </div>
              <h3 className="font-heading font-bold text-foreground mb-2">{d.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{d.desc}</p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-10 text-muted-foreground font-medium"
        >
          Comece usando os dispositivos que você{" "}
          <span className="text-primary font-bold">já tem</span> no restaurante.
        </motion.p>
      </div>
    </section>
  );
};

export default DevicesSection;
