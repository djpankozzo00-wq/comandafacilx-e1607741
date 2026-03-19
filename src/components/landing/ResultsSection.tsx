import { motion } from "framer-motion";
import { TrendingUp, DollarSign, XCircle } from "lucide-react";

const stats = [
  {
    icon: TrendingUp,
    value: "+35%",
    label: "na velocidade de atendimento",
    color: "text-emerald-600",
    bg: "bg-white",
    iconBg: "bg-emerald-50",
    border: "border-emerald-100 border-t-[3px] border-t-emerald-500",
  },
  {
    icon: DollarSign,
    value: "+20%",
    label: "no faturamento médio mensal",
    color: "text-primary",
    bg: "bg-white",
    iconBg: "bg-primary/8",
    border: "border-primary/10 border-t-[3px] border-t-primary",
  },
  {
    icon: XCircle,
    value: "-90%",
    label: "em erros de pedidos",
    color: "text-amber-600",
    bg: "bg-white",
    iconBg: "bg-amber-50",
    border: "border-amber-100 border-t-[3px] border-t-amber-500",
  },
];

const ResultsSection = () => {
  return (
    <section id="resultados" className="section-padding">
      <div className="container mx-auto px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-16"
        >
          <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-4 py-1.5 rounded-full mb-4 tracking-wider uppercase">
            Resultados comprovados
          </span>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mt-2 tracking-tight">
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
              whileHover={{ scale: 1.03, y: -4 }}
              className={`${s.bg} ${s.border} border rounded-2xl p-10 transition-all duration-300 shadow-sm hover:shadow-md`}
            >
              <div className={`w-14 h-14 ${s.iconBg} rounded-2xl flex items-center justify-center mx-auto mb-5`}>
                <s.icon className={`h-7 w-7 ${s.color}`} />
              </div>
              <p className={`text-5xl font-heading font-extrabold ${s.color} tracking-tight`}>{s.value}</p>
              <p className="mt-3 text-muted-foreground text-sm leading-relaxed">{s.label}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          viewport={{ once: true }}
          className="mt-12"
        >
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-foreground/[0.03] border border-border rounded-2xl">
            <p className="text-base text-muted-foreground">
              Mais organização. Mais clientes atendidos.{" "}
              <span className="text-primary font-bold">Mais lucro no final do mês.</span>
            </p>
          </div>
        </motion.div>
      </div>
    </section>
  );
};

export default ResultsSection;
