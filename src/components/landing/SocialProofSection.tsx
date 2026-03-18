import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, UtensilsCrossed, ChevronDown, ChevronUp } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Testimonial {
  id: string;
  author_name: string;
  message: string;
  rating: number;
  created_at: string;
}

const FAKE_NAMES = [
  "Restaurante Sabor & Arte", "Cantina Bella Massa", "Churrascaria Fogo Nobre",
  "Bistrô da Praça", "Sushi Kento", "Pizzaria Don Marco",
  "Bar e Grill Tropical", "Padaria Pão Dourado", "Café com Letras",
  "Espetinho do Zé", "Boteco do Mané", "Taqueria El Fuego",
  "Doceria Amor Doce", "Hamburgueria Prime", "Creperia La Belle",
  "Restaurante Tempero Caseiro", "Lanchonete Boa Vista", "Petiscaria do Porto",
  "Comida Mineira da Vovó", "Açaí Mania", "Sorveteria Gelato",
];

const FAKE_MESSAGES = [
  "Sistema incrível! Nossos pedidos ficaram muito mais organizados.",
  "Melhor investimento que fizemos pro nosso restaurante. Recomendo!",
  "Os clientes adoraram poder fazer pedidos pelo celular. Muito prático!",
  "Reduziu o tempo de atendimento pela metade. Sensacional!",
  "Fácil de usar, até meus funcionários mais velhos aprenderam rápido.",
  "O controle de mesas em tempo real mudou nosso fluxo de trabalho.",
  "Antes perdíamos pedidos no papel, agora tudo digital e sem erro.",
  "Atendimento ao cliente melhorou 100% depois do ComandaFácil.",
  "Nosso faturamento aumentou 30% com a agilidade do sistema.",
  "Interface bonita e simples. Clientes sempre elogiam.",
  "Funciona perfeitamente no celular, tablet e computador.",
  "Não volto mais pro papel! ComandaFácil é essencial.",
  "Meus garçons agradecem, menos correria e mais organização.",
  "Excelente custo-benefício, vale cada centavo.",
  "Impressionante como é rápido. Pedido sai na hora pra cozinha.",
  "Já indiquei pra 3 amigos donos de restaurante. Todos aprovaram!",
  "A função de pagamento facilitou muito o fechamento das contas.",
  "Suporte excelente, sempre respondem rápido quando preciso.",
];

const getRandomInterval = () => {
  return Math.floor(Math.random() * (7200000 - 60000 + 1)) + 60000;
};

const INITIAL_VISIBLE = 6;
const LOAD_MORE_COUNT = 6;

const SocialProofSection = () => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);
  const [visibleCount, setVisibleCount] = useState(INITIAL_VISIBLE);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const fetchTestimonials = async () => {
    const { data } = await supabase
      .from("testimonials")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setTestimonials(data as Testimonial[]);
  };

  const insertFakeTestimonial = async () => {
    const name = FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)];
    const message = FAKE_MESSAGES[Math.floor(Math.random() * FAKE_MESSAGES.length)];
    const rating = Math.random() < 0.7 ? 5 : Math.random() < 0.5 ? 4 : 3;

    await supabase.from("testimonials").insert({
      author_name: name,
      message,
      rating,
    });

    scheduleNext();
  };

  const scheduleNext = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(insertFakeTestimonial, getRandomInterval());
  };

  useEffect(() => {
    fetchTestimonials();
    scheduleNext();

    const channel = supabase
      .channel("testimonials-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "testimonials" }, () => fetchTestimonials())
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  if (testimonials.length === 0) return null;

  const visibleTestimonials = testimonials.slice(0, visibleCount);
  const hasMore = visibleCount < testimonials.length;
  const isExpanded = visibleCount > INITIAL_VISIBLE;

  const handleShowMore = () => {
    setVisibleCount((prev) => Math.min(prev + LOAD_MORE_COUNT, testimonials.length));
  };

  const handleCollapse = () => {
    setVisibleCount(INITIAL_VISIBLE);
  };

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
          <p className="text-muted-foreground mt-2 text-sm">
            {testimonials.length} depoimento{testimonials.length !== 1 ? "s" : ""} de quem já usa
          </p>
        </motion.div>

        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <AnimatePresence mode="popLayout">
            {visibleTestimonials.map((t, i) => (
              <motion.div
                key={t.id}
                initial={{ opacity: 0, y: 30, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ delay: (i % 6) * 0.05 }}
                layout
                className="bg-card rounded-2xl p-8 shadow-card text-left"
              >
                <div className="flex gap-1 mb-4">
                  {[...Array(t.rating)].map((_, j) => (
                    <Star key={j} className="h-4 w-4 fill-warning text-warning" />
                  ))}
                  {[...Array(5 - t.rating)].map((_, j) => (
                    <Star key={`e-${j}`} className="h-4 w-4 text-muted" />
                  ))}
                </div>
                <p className="text-foreground italic mb-6 line-clamp-4">"{t.message}"</p>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                      <UtensilsCrossed className="h-5 w-5 text-primary" />
                    </div>
                    <span className="font-heading font-semibold text-sm text-foreground">{t.author_name}</span>
                  </div>
                  <span className="text-[10px] text-muted-foreground">
                    {new Date(t.created_at).toLocaleDateString("pt-BR")}
                  </span>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>

        {/* Show more / collapse controls */}
        {testimonials.length > INITIAL_VISIBLE && (
          <div className="mt-8 flex items-center justify-center gap-3">
            {hasMore && (
              <button
                onClick={handleShowMore}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-primary/10 text-primary font-semibold text-sm hover:bg-primary/20 transition-colors"
              >
                <ChevronDown className="h-4 w-4" />
                Ver mais ({testimonials.length - visibleCount} restantes)
              </button>
            )}
            {isExpanded && (
              <button
                onClick={handleCollapse}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-muted text-muted-foreground font-semibold text-sm hover:bg-muted/80 transition-colors"
              >
                <ChevronUp className="h-4 w-4" />
                Recolher
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
};

export default SocialProofSection;
