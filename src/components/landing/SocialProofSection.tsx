import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Star, UtensilsCrossed, ChevronDown, ChevronUp, Quote } from "lucide-react";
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

const getInitials = (name: string) => {
  return name.split(" ").slice(0, 2).map((w) => w[0]).join("").toUpperCase();
};

const AVATAR_COLORS = [
  "bg-red-100 text-red-600",
  "bg-blue-100 text-blue-600",
  "bg-emerald-100 text-emerald-600",
  "bg-amber-100 text-amber-600",
  "bg-violet-100 text-violet-600",
  "bg-pink-100 text-pink-600",
];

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
    await supabase.from("testimonials").insert({ author_name: name, message, rating });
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

  return (
    <section id="depoimentos" className="section-padding section-alt">
      <div className="container mx-auto px-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-4 py-1.5 rounded-full mb-4 tracking-wider uppercase">
            Depoimentos
          </span>
          <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground mt-2 tracking-tight">
            Restaurantes que confiam na nossa{" "}
            <span className="text-primary">tecnologia</span>
          </h2>
          <p className="text-muted-foreground mt-3 text-sm">
            {testimonials.length} depoimento{testimonials.length !== 1 ? "s" : ""} de quem já usa
          </p>
        </motion.div>

        <div className="grid md:grid-cols-3 gap-5">
          <AnimatePresence mode="popLayout">
            {visibleTestimonials.map((t, i) => {
              const colorClass = AVATAR_COLORS[i % AVATAR_COLORS.length];
              return (
                <motion.div
                  key={t.id}
                  initial={{ opacity: 0, y: 30, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: (i % 6) * 0.05 }}
                  layout
                  className="bg-white rounded-2xl p-6 shadow-sm border border-border hover:shadow-md transition-all duration-300 flex flex-col"
                >
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex gap-0.5">
                      {[...Array(t.rating)].map((_, j) => (
                        <Star key={j} className="h-4 w-4 fill-amber-400 text-amber-400" />
                      ))}
                      {[...Array(5 - t.rating)].map((_, j) => (
                        <Star key={`e-${j}`} className="h-4 w-4 text-muted-foreground/20 fill-muted-foreground/10" />
                      ))}
                    </div>
                    <Quote className="h-5 w-5 text-primary/20 flex-shrink-0" />
                  </div>

                  <p className="text-foreground/80 text-sm leading-relaxed flex-1 mb-5">
                    "{t.message}"
                  </p>

                  <div className="flex items-center gap-3 pt-4 border-t border-border/60">
                    <div className={`w-9 h-9 rounded-full ${colorClass} flex items-center justify-center flex-shrink-0 text-xs font-bold`}>
                      {getInitials(t.author_name)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm text-foreground truncate">{t.author_name}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {new Date(t.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })}
                      </p>
                    </div>
                    <div className="w-7 h-7 rounded-lg bg-primary/8 flex items-center justify-center flex-shrink-0">
                      <UtensilsCrossed className="h-3.5 w-3.5 text-primary" />
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {testimonials.length > INITIAL_VISIBLE && (
          <div className="mt-10 flex items-center justify-center gap-3">
            {hasMore && (
              <button
                onClick={() => setVisibleCount((prev) => Math.min(prev + LOAD_MORE_COUNT, testimonials.length))}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-white border border-border text-sm font-semibold text-foreground hover:bg-muted/50 transition-all shadow-sm hover:shadow"
              >
                <ChevronDown className="h-4 w-4" />
                Ver mais ({testimonials.length - visibleCount} restantes)
              </button>
            )}
            {isExpanded && (
              <button
                onClick={() => setVisibleCount(INITIAL_VISIBLE)}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-muted text-muted-foreground text-sm font-semibold hover:bg-muted/80 transition-colors"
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
