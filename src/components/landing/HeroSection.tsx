import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { CheckCircle, ArrowRight, Star, TrendingUp, BarChart3, Zap } from "lucide-react";
import heroPhone from "@/assets/hero-phone-mockup.png";
import avatar1 from "@/assets/avatar-1.png";
import avatar2 from "@/assets/avatar-2.png";
import avatar3 from "@/assets/avatar-3.png";

interface HeroSectionProps {
  onCtaClick: () => void;
}

const HeroSection = ({ onCtaClick }: HeroSectionProps) => {
  return (
    <section className="relative pt-24 pb-16 md:pt-32 md:pb-24 overflow-hidden">
      {/* Background gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-primary/5 via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-20 right-0 w-96 h-96 bg-primary/5 rounded-full blur-3xl pointer-events-none" />

      <div className="container mx-auto px-4 relative">
        {/* Social proof bar */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-center gap-3 mb-8"
        >
          <div className="flex -space-x-2">
            {[avatar1, avatar2, avatar3].map((src, i) => (
              <div key={i} className="w-9 h-9 rounded-full border-2 border-white shadow-md overflow-hidden flex-shrink-0">
                <img src={src} alt="Cliente satisfeito" className="w-full h-full object-cover object-top" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-1.5 bg-amber-50 border border-amber-200 rounded-full px-3 py-1.5 text-sm">
            <div className="flex">
              {[1,2,3,4,5].map(i => <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
            </div>
            <span className="text-amber-700 font-semibold">+200 restaurantes usam</span>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-12 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-heading font-extrabold leading-tight text-foreground">
              Sua Comanda{" "}
              <span className="text-primary relative">
                Digital
                <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 5.5C47.6667 2.16667 147.6 -1.4 199 5.5" stroke="currentColor" strokeWidth="3" strokeLinecap="round" className="text-primary/30"/>
                </svg>
              </span>
            </h1>
            <p className="mt-3 text-xl md:text-2xl font-heading font-medium text-muted-foreground">
              Rápida, Simples e em Tempo Real
            </p>
            <p className="mt-5 text-lg text-muted-foreground max-w-lg leading-relaxed">
              Elimine erros de pedidos, agilize o fechamento de contas e aumente o faturamento do seu restaurante com nossa Comanda Eletrônica Inteligente.
            </p>

            <div className="mt-6 flex flex-col gap-2.5">
              {[
                { icon: TrendingUp, text: "Mais agilidade e menos erros no atendimento" },
                { icon: BarChart3, text: "Controle total das mesas e vendas em tempo real" },
                { icon: Zap, text: "Configuração em minutos — funciona em qualquer dispositivo" },
              ].map(({ icon: Icon, text }, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -15 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.3 + i * 0.1 }}
                  className="flex items-center gap-2.5 text-foreground"
                >
                  <div className="w-6 h-6 rounded-full bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <span className="text-sm">{text}</span>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-8 flex flex-col sm:flex-row gap-3"
            >
              <Button variant="cta" size="xl" onClick={onCtaClick} className="gap-2 shadow-lg">
                TESTE GRÁTIS AGORA
                <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-4 flex flex-wrap gap-x-4 gap-y-1 text-sm text-muted-foreground"
            >
              <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-emerald-500" /> 15 dias grátis</span>
              <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-emerald-500" /> Sem cartão de crédito</span>
              <span className="flex items-center gap-1"><CheckCircle className="h-4 w-4 text-emerald-500" /> Suporte incluso</span>
            </motion.div>
          </motion.div>

          {/* Hero image — phone mockup in restaurant */}
          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative"
          >
            {/* Top badge */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.9 }}
              className="absolute -top-4 left-4 bg-emerald-500 text-white rounded-xl px-3 py-2 shadow-lg z-10 text-sm font-bold flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-white/80 animate-pulse inline-block" />
              Pedido recebido em tempo real!
            </motion.div>

            {/* Bottom stat card with avatar */}
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 1.1 }}
              className="absolute -bottom-5 -right-3 bg-card border border-border rounded-xl px-3 py-2.5 shadow-xl z-10 flex items-center gap-3"
            >
              <div className="w-8 h-8 rounded-full overflow-hidden flex-shrink-0 border-2 border-emerald-400">
                <img src={avatar1} alt="Dono satisfeito" className="w-full h-full object-cover object-top" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Hoje no restaurante</p>
                <p className="text-sm font-bold text-emerald-600">+R$ 1.250 faturados</p>
              </div>
            </motion.div>

            {/* Main image */}
            <div className="rounded-2xl overflow-hidden shadow-2xl ring-1 ring-border/50">
              <img
                src={heroPhone}
                alt="Cliente usando ComandaFácil no celular em restaurante elegante"
                className="w-full h-auto object-cover"
              />
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default HeroSection;
