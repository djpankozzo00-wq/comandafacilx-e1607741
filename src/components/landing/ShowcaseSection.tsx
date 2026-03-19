import { motion } from "framer-motion";
import { CheckCircle2, TrendingUp, Clock, Users } from "lucide-react";
import restaurantImg from "@/assets/restaurant-professional.png";

const stats = [
  { icon: TrendingUp, value: "+38%", label: "aumento no faturamento médio" },
  { icon: Clock, value: "3x", label: "mais rápido no fechamento de contas" },
  { icon: Users, value: "+200", label: "restaurantes já usam" },
];

const ShowcaseSection = () => {
  return (
    <section className="section-padding overflow-hidden">
      <div className="container mx-auto px-6">
        <div className="grid lg:grid-cols-2 gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="relative"
          >
            <div className="rounded-3xl overflow-hidden shadow-[0_20px_60px_rgba(0,0,0,0.12)] ring-1 ring-black/5">
              <img
                src={restaurantImg}
                alt="Garçom usando ComandaFácil em restaurante elegante"
                className="w-full h-auto object-cover"
              />
            </div>

            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: 10 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.5 }}
              className="absolute -bottom-5 -right-4 bg-white border border-border rounded-2xl px-4 py-3 shadow-xl"
            >
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                  <TrendingUp className="h-5 w-5 text-emerald-600" />
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Faturamento médio</p>
                  <p className="font-heading font-bold text-emerald-600 text-lg leading-tight">+38% por mês</p>
                </div>
              </div>
            </motion.div>

            <motion.div
              initial={{ opacity: 0, scale: 0.85, y: -10 }}
              whileInView={{ opacity: 1, scale: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: 0.6 }}
              className="absolute -top-4 -left-4 bg-primary text-white rounded-xl px-3.5 py-2 shadow-lg text-sm font-semibold flex items-center gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              Atendimento em tempo real
            </motion.div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 40 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
            className="flex flex-col gap-6"
          >
            <div>
              <span className="inline-block bg-primary/10 text-primary text-xs font-bold px-4 py-1.5 rounded-full mb-5 tracking-wider uppercase">
                Feito para o seu restaurante
              </span>
              <h2 className="text-3xl md:text-4xl font-heading font-bold text-foreground leading-tight tracking-tight">
                Seus garçons atendendo{" "}
                <span className="text-primary">mais rápido</span>{" "}
                com menos esforço
              </h2>
              <p className="mt-4 text-base text-muted-foreground leading-relaxed">
                Com o ComandaFácil, cada pedido vai direto do celular do cliente para o painel do restaurante — sem papel, sem grito e sem erro.
              </p>
            </div>

            <div className="flex flex-col gap-2.5">
              {[
                "Pedidos chegam em tempo real na cozinha",
                "Clientes acompanham o status do pedido",
                "Fechamento de conta em segundos",
                "Funciona em qualquer celular, sem app",
              ].map((item) => (
                <div key={item} className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
                  <CheckCircle2 className="h-5 w-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                  <span className="text-foreground text-sm font-medium leading-relaxed">{item}</span>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-3 gap-3 pt-1">
              {stats.map(({ icon: Icon, value, label }) => (
                <div key={label} className="bg-muted/40 rounded-xl p-4 text-center border border-border hover:bg-muted/60 transition-colors">
                  <div className="w-8 h-8 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-2">
                    <Icon className="h-4 w-4 text-primary" />
                  </div>
                  <p className="font-heading font-extrabold text-xl text-foreground">{value}</p>
                  <p className="text-[11px] text-muted-foreground leading-tight mt-0.5">{label}</p>
                </div>
              ))}
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};

export default ShowcaseSection;
