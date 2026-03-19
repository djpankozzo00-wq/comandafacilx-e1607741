import { motion } from "framer-motion";
import { Zap, MousePointerClick, ShieldX, CreditCard } from "lucide-react";

const benefits = [
  {
    icon: Zap,
    title: "Tempo Real",
    desc: "Pedidos enviados da mesa direto para o painel do restaurante, instantaneamente.",
    sub: "Sem papel. Sem confusão.",
    color: "text-amber-600",
    iconBg: "bg-amber-50",
    borderTop: "border-t-amber-400",
  },
  {
    icon: MousePointerClick,
    title: "Super Simples",
    desc: "Interface que qualquer pessoa aprende a usar em menos de 5 minutos.",
    sub: "Treinamento quase zero.",
    color: "text-blue-600",
    iconBg: "bg-blue-50",
    borderTop: "border-t-blue-400",
  },
  {
    icon: ShieldX,
    title: "Zero Erros",
    desc: "Pedidos digitais eliminam confusões e prejuízos no fechamento da conta.",
    sub: "Mais precisão. Mais lucro.",
    color: "text-emerald-600",
    iconBg: "bg-emerald-50",
    borderTop: "border-t-emerald-400",
  },
  {
    icon: CreditCard,
    title: "Fechar Rápido",
    desc: "Calcule contas automaticamente e finalize pagamentos em segundos.",
    sub: "Mais mesas rotativas por dia.",
    color: "text-primary",
    iconBg: "bg-primary/8",
    borderTop: "border-t-primary",
  },
];

const BenefitsSection = () => {
  return (
    <section id="beneficios" className="section-padding section-alt">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-4 py-1.5 rounded-full mb-4 tracking-wider uppercase">
            Por que escolher o ComandaFácil?
          </span>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mt-2 tracking-tight">
            Mais organização. Mais rapidez.{" "}
            <span className="text-primary">Mais lucro.</span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-5">
          {benefits.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              whileHover={{ y: -5 }}
              className={`bg-white rounded-2xl p-7 border border-border border-t-[3px] ${b.borderTop} hover:shadow-lg transition-all duration-300`}
            >
              <div className={`w-12 h-12 rounded-xl ${b.iconBg} flex items-center justify-center mb-5`}>
                <b.icon className={`h-6 w-6 ${b.color}`} />
              </div>
              <h3 className="font-heading font-bold text-lg text-foreground mb-2">{b.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{b.desc}</p>
              <p className={`${b.color} font-semibold text-sm mt-4 flex items-center gap-1`}>
                <span>→</span> {b.sub}
              </p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BenefitsSection;
