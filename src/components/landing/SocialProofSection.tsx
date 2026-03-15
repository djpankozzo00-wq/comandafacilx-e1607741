import { motion } from "framer-motion";
import { Star, UtensilsCrossed } from "lucide-react";

const testimonials = [
  {
    name: "Restaurante Sabor & Arte",
    text: "Depois que começamos a usar a comanda eletrônica, nosso atendimento ficou muito mais rápido e sem erros.",
  },
  {
    name: "Pizzaria Bella Napoli",
    text: "A interface é tão simples que nossos garçons aprenderam em menos de 10 minutos. Impressionante!",
  },
  {
    name: "Bar do Chef",
    text: "O controle de mesas em tempo real mudou completamente nossa operação. Recomendo demais.",
  },
];

const SocialProofSection = () => {
  return (
    <section className="section-padding section-alt">
      <div className="container mx-auto px-4 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground">
            Restaurantes que confiam na nossa <span className="text-primary">tecnologia</span>
          </h2>
        </motion.div>

        <div className="mt-16 grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: i * 0.1 }}
              className="bg-card rounded-2xl p-8 shadow-card text-left"
            >
              <div className="flex gap-1 mb-4">
                {[...Array(5)].map((_, j) => (
                  <Star key={j} className="h-4 w-4 fill-warning text-warning" />
                ))}
              </div>
              <p className="text-foreground italic mb-6">"{t.text}"</p>
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <UtensilsCrossed className="h-5 w-5 text-primary" />
                </div>
                <span className="font-heading font-semibold text-sm text-foreground">{t.name}</span>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default SocialProofSection;
