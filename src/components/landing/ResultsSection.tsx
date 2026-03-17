import { motion } from "framer-motion";
import { TrendingUp, DollarSign, XCircle } from "lucide-react";

const stats = [
  { icon: TrendingUp, value: "+35%", label: "na velocidade de atendimento", color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
  { icon: DollarSign, value: "+20%", label: "no faturamento médio mensal", color: "text-primary", bg: "bg-primary/5 border-primary/20" },
  { icon: XCircle, value: "-90%", label: "em erros de pedidos", color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
];

const ResultsSection = () => {
  return (
    <section id="resultados" className="section-padding">
      <div className="container mx-auto px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-14"
        >
          <span className="inline-block bg-primary/10 text-primary text-sm font-semibold px-3 py-1 rounded-full mb-3">
            Resultados comprovados
          </span>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mt-2">
            Restaurantes que usam o ComandaFácil{" "}
            <span className="text-primary">crescem mais</span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-6 max-w-4xl mx-auto">
          {stats.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.85 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.15 }}
              whileHover={{ scale: 1.03 }}
              className={`${s.bg} border rounded-2xl p-10 transition-all shadow-sm`}
            >
              <s.icon className={`h-10 w-10 mx-auto mb-4 ${s.color}`} />
              <p className={`text-5xl font-heading font-extrabold ${s.color}`}>{s.value}</p>
              <p className="mt-3 text-muted-foreground text-sm leading-relaxed">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-10 text-lg text-muted-foreground"
        >
          Mais organização. Mais clientes atendidos.{" "}
          <span className="text-primary font-bold">Mais lucro no final do mês.</span>
        </motion.p>
      </div>
    </section>
  );
};

export default ResultsSection;
