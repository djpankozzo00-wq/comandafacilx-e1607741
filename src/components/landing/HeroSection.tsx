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
    <section className="relative pt-28 pb-20 md:pt-36 md:pb-28 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-br from-primary/[0.04] via-transparent to-transparent pointer-events-none" />
      <div className="absolute top-16 right-0 w-[500px] h-[500px] bg-primary/[0.06] rounded-full blur-[80px] pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-[300px] h-[300px] bg-amber-50/60 rounded-full blur-[60px] pointer-events-none" />

      <div className="container mx-auto px-6 relative">
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="flex items-center justify-center gap-3 mb-10"
        >
          <div className="flex -space-x-2.5">
            {[avatar1, avatar2, avatar3].map((src, i) => (
              <div key={i} className="w-9 h-9 rounded-full border-2 border-white shadow-md overflow-hidden flex-shrink-0">
                <img src={src} alt="Cliente satisfeito" className="w-full h-full object-cover object-top" />
              </div>
            ))}
          </div>
          <div className="flex items-center gap-2 bg-white border border-amber-200 rounded-full px-4 py-1.5 text-sm shadow-sm">
            <div className="flex">
              {[1,2,3,4,5].map(i => <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />)}
            </div>
            <span className="text-amber-700 font-semibold text-xs tracking-wide">+200 restaurantes confiam</span>
          </div>
        </motion.div>

        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <h1 className="text-[2.75rem] md:text-5xl lg:text-[3.5rem] font-heading font-extrabold leading-[1.1] tracking-tight text-foreground">
              Sua Comanda{" "}
              <span className="text-primary relative inline-block">
                Digital
                <svg className="absolute -bottom-1.5 left-0 w-full" viewBox="0 0 200 8" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M1 5.5C47.6667 2.16667 147.6 -1.4 199 5.5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="text-primary/25"/>
                </svg>
              </span>
            </h1>
            <p className="mt-4 text-xl md:text-2xl font-heading font-medium text-muted-foreground tracking-tight">
              Rápida, Simples e em Tempo Real
            </p>
            <p className="mt-5 text-base text-muted-foreground max-w-lg leading-relaxed">
              Elimine erros de pedidos, agilize o fechamento de contas e aumente o faturamento do seu restaurante com nossa Comanda Eletrônica Inteligente.
            </p>

            <div className="mt-7 flex flex-col gap-3">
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
                  className="flex items-center gap-3 text-foreground"
                >
                  <div className="w-7 h-7 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Icon className="h-3.5 w-3.5 text-primary" />
                  </div>
                  <span className="text-sm font-medium">{text}</span>
                </motion.div>
              ))}
            </div>

            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.6 }}
              className="mt-9 flex flex-col sm:flex-row gap-3"
            >
              <Button variant="cta" size="xl" onClick={onCtaClick} className="gap-2 shadow-xl hover:shadow-2xl transition-shadow">
                TESTE GRÁTIS AGORA
                <ArrowRight className="h-4 w-4" />
              </Button>
            </motion.div>

            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.8 }}
              className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-muted-foreground"
            >
              <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-emerald-500" /> 15 dias grátis</span>
              <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-emerald-500" /> Sem cartão de crédito</span>
              <span className="flex items-center gap-1.5"><CheckCircle className="h-4 w-4 text-emerald-500" /> Suporte incluso</span>
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.7, delay: 0.2 }}
            className="relative"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: -8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 0.9 }}
              className="absolute -top-4 left-6 bg-emerald-500 text-white rounded-xl px-4 py-2 shadow-lg z-10 text-sm font-semibold flex items-center gap-2"
            >
              <span className="w-2 h-2 rounded-full bg-white/80 animate-pulse inline-block" />
              Pedido recebido em tempo real!
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.8, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ delay: 1.1 }}
              className="absolute -bottom-5 -right-3 bg-white border border-border rounded-2xl px-4 py-3 shadow-xl z-10 flex items-center gap-3"
            >
              <div className="w-9 h-9 rounded-full overflow-hidden flex-shrink-0 border-2 border-emerald-400 shadow-sm">
                <img src={avatar1} alt="Dono satisfeito" className="w-full h-full object-cover object-top" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">Hoje no restaurante</p>
                <p className="text-sm font-bold text-emerald-600">+R$ 1.250 faturados</p>
              </div>
            </motion.div>

            <div className="rounded-3xl overflow-hidden shadow-[0_24px_64px_rgba(0,0,0,0.14)] ring-1 ring-black/5">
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
