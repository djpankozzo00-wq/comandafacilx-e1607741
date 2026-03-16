import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import { Star, UtensilsCrossed } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";

interface Testimonial {
  id: string;
  author_name: string;
  message: string;
  rating: number;
  created_at: string;
}

const SocialProofSection = () => {
  const [testimonials, setTestimonials] = useState<Testimonial[]>([]);

  const fetchTestimonials = async () => {
    const { data } = await supabase
      .from("testimonials")
      .select("*")
      .order("created_at", { ascending: false });
    if (data) setTestimonials(data as Testimonial[]);
  };

  useEffect(() => {
    fetchTestimonials();

    const channel = supabase
      .channel("testimonials-rt")
      .on("postgres_changes", { event: "*", schema: "public", table: "testimonials" }, () => fetchTestimonials())
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, []);

  if (testimonials.length === 0) return null;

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
          {testimonials.map((t, i) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 30 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 6) * 0.1 }}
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
              <p className="text-foreground italic mb-6">"{t.message}"</p>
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
        </div>
      </div>
    </section>
  );
};

export default SocialProofSection;
