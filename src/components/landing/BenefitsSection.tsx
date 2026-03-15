import { motion } from "framer-motion";
import { Zap, MousePointerClick, ShieldX, CreditCard } from "lucide-react";

const benefits = [
  {
    icon: Zap,
    title: "Atualização em Tempo Real",
    desc: "Pedidos enviados direto da mesa para a cozinha instantaneamente.",
    sub: "Sem papel. Sem confusão.",
  },
  {
    icon: MousePointerClick,
    title: "Design Intuitivo",
    desc: "Interface simples que qualquer garçom aprende em minutos.",
    sub: "Treinamento quase zero.",
  },
  {
    icon: ShieldX,
    title: "Redução de Erros",
    desc: "Acabe com pedidos errados e prejuízos no fechamento da conta.",
    sub: "Mais precisão no atendimento.",
  },
  {
    icon: CreditCard,
    title: "Fechamento em Segundos",
    desc: "Calcule contas automaticamente e finalize pagamentos rapidamente.",
    sub: "Mais mesas atendidas por dia.",
  },
];

const BenefitsSection = () => {
  return (
    <section id="beneficios" className="section-padding section-alt">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Mais organização. Mais rapidez. <span className="text-primary">Mais lucro.</span>
          </h2>
        </motion.div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {benefits.map((b, i) => (
            <motion.div
              key={b.title}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-card rounded-2xl p-8 shadow-card hover:shadow-card-hover transition-shadow duration-300"
            >
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center mb-5">
                <b.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-heading font-semibold text-lg text-foreground mb-2">{b.title}</h3>
              <p className="text-muted-foreground text-sm">{b.desc}</p>
              <p className="text-primary font-medium text-sm mt-2">{b.sub}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default BenefitsSection;
