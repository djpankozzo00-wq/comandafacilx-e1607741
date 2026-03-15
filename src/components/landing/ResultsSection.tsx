import { motion } from "framer-motion";
import { TrendingUp, DollarSign, XCircle } from "lucide-react";

const stats = [
  { icon: TrendingUp, value: "+35%", label: "na velocidade de atendimento", color: "text-success" },
  { icon: DollarSign, value: "+20%", label: "no faturamento médio", color: "text-primary" },
  { icon: XCircle, value: "-90%", label: "em erros de pedidos", color: "text-warning" },
];

const ResultsSection = () => {
  return (
    <section id="resultados" className="section-padding">
      <div className="container mx-auto px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Restaurantes que usam nosso sistema <span className="text-primary">aumentam:</span>
          </h2>
        </motion.div>

        <div className="mt-16 grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.8 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              className="bg-card rounded-2xl p-10 shadow-card"
            >
              <s.icon className={`h-10 w-10 mx-auto mb-4 ${s.color}`} />
              <p className={`text-5xl font-heading font-extrabold ${s.color}`}>{s.value}</p>
              <p className="mt-3 text-muted-foreground text-sm">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-10 text-lg text-muted-foreground"
        >
          Mais organização. Mais clientes atendidos. <span className="text-primary font-bold">Mais lucro no final do mês.</span>
        </motion.p>
      </div>
    </section>
  );
};

export default ResultsSection;
