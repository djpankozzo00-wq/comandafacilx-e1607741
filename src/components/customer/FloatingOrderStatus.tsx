import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Clock, Truck, CheckCircle, X, Wallet, ChefHat } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

interface FloatingOrderStatusProps {
  orderId: string;
  tableNumber: number;
  onClose: () => void;
  onNewOrder: () => void;
  onRequestPayment?: () => void;
}

type OrderStatus = "preparando" | "a_caminho" | "entregue" | "aberta" | "fechado";

const statusConfig: Record<OrderStatus, {
  icon: React.ElementType;
  label: string;
  sublabel: string;
  bg: string;
  border: string;
  dot: string;
  textColor: string;
  steps: number;
}> = {
  preparando: {
    icon: ChefHat,
    label: "Preparando seu pedido",
    sublabel: "Aguarde, estamos preparando tudo com carinho!",
    bg: "bg-amber-50",
    border: "border-amber-200",
    dot: "bg-amber-400",
    textColor: "text-amber-700",
    steps: 1,
  },
  a_caminho: {
    icon: Truck,
    label: "Pedido a caminho!",
    sublabel: "Seu pedido está sendo levado até você.",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
    textColor: "text-blue-700",
    steps: 2,
  },
  entregue: {
    icon: CheckCircle,
    label: "Pedido entregue!",
    sublabel: "Bom apetite! 😋",
    bg: "bg-emerald-50",
    border: "border-emerald-200",
    dot: "bg-emerald-500",
    textColor: "text-emerald-700",
    steps: 3,
  },
  aberta: {
    icon: Wallet,
    label: "Conta aberta",
    sublabel: "Aguardando confirmação do pagamento.",
    bg: "bg-blue-50",
    border: "border-blue-200",
    dot: "bg-blue-500",
    textColor: "text-blue-700",
    steps: 3,
  },
  fechado: {
    icon: CheckCircle,
    label: "Pagamento confirmado",
    sublabel: "Obrigado pela visita! Volte sempre 👋",
    bg: "bg-muted",
    border: "border-border",
    dot: "bg-muted-foreground",
    textColor: "text-muted-foreground",
    steps: 3,
  },
};

const STEPS = [
  { label: "Pedido", status: "preparando" },
  { label: "A caminho", status: "a_caminho" },
  { label: "Entregue", status: "entregue" },
];

const FloatingOrderStatus = ({ orderId, tableNumber, onClose, onNewOrder, onRequestPayment }: FloatingOrderStatusProps) => {
  const [status, setStatus] = useState<OrderStatus>("preparando");
  const [prevStatus, setPrevStatus] = useState<OrderStatus | null>(null);

  useEffect(() => {
    const fetchStatus = async () => {
      const { data } = await supabase.from("orders").select("status").eq("id", orderId).single();
      if (data) setStatus(data.status as OrderStatus);
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);

    const channel = supabase
      .channel("float-order-" + orderId)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` }, (payload) => {
        const newStatus = (payload.new as any).status as OrderStatus;
        setPrevStatus(status);
        setStatus(newStatus);
      })
      .subscribe();

    return () => {
      clearInterval(interval);
      supabase.removeChannel(channel);
    };
  }, [orderId]);

  useEffect(() => {
    if (status === "fechado") {
      const timeout = setTimeout(() => onClose(), 5000);
      return () => clearTimeout(timeout);
    }
  }, [status, onClose]);

  const config = statusConfig[status] || statusConfig.preparando;
  const Icon = config.icon;
  const currentStep = config.steps;

  return (
    <AnimatePresence>
      <motion.div
        key={status}
        initial={{ y: 80, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        exit={{ y: 80, opacity: 0 }}
        transition={{ type: "spring", stiffness: 300, damping: 30 }}
        className="fixed bottom-4 left-3 right-3 z-50 max-w-sm mx-auto"
      >
        <div className={`${config.bg} border-2 ${config.border} rounded-2xl shadow-xl overflow-hidden`}>
          {/* Progress bar */}
          <div className="h-1 bg-black/10">
            <motion.div
              className={`h-full ${config.dot}`}
              initial={{ width: `${(currentStep / 3) * 100 * 0.5}%` }}
              animate={{ width: `${(currentStep / 3) * 100}%` }}
              transition={{ duration: 0.6, ease: "easeOut" }}
            />
          </div>

          <div className="p-4">
            <div className="flex items-start gap-3">
              {/* Icon with pulse */}
              <div className="relative flex-shrink-0 mt-0.5">
                {status !== "fechado" && status !== "entregue" && (
                  <motion.div
                    className={`absolute inset-0 rounded-full ${config.dot} opacity-20`}
                    animate={{ scale: [1, 1.6, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                  />
                )}
                <div className={`w-11 h-11 rounded-full ${config.bg} border-2 ${config.border} flex items-center justify-center`}>
                  <Icon className={`h-5 w-5 ${config.textColor}`} />
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 min-w-0">
                <p className={`font-heading font-bold text-sm ${config.textColor}`}>{config.label}</p>
                <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{config.sublabel}</p>
                <p className="text-xs text-muted-foreground mt-1 font-medium">Mesa {tableNumber}</p>

                {/* Step indicators */}
                <div className="flex items-center gap-1.5 mt-2">
                  {STEPS.map((step, i) => (
                    <div key={step.status} className="flex items-center gap-1">
                      <div className={`w-2 h-2 rounded-full transition-all ${
                        i + 1 < currentStep ? config.dot :
                        i + 1 === currentStep ? `${config.dot} ring-2 ring-offset-1 ring-offset-transparent ring-current` :
                        "bg-black/10"
                      }`} />
                      {i < STEPS.length - 1 && (
                        <div className={`w-4 h-0.5 rounded-full ${i + 1 < currentStep ? config.dot : "bg-black/10"}`} />
                      )}
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-col gap-1.5 flex-shrink-0">
                <button
                  onClick={onClose}
                  className="w-7 h-7 rounded-full bg-black/10 hover:bg-black/20 flex items-center justify-center transition-colors"
                >
                  <X className="h-3.5 w-3.5 text-foreground/60" />
                </button>
              </div>
            </div>

            {/* CTA buttons */}
            <AnimatePresence>
              {status === "entregue" && (
                <motion.div
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  className="flex gap-2 mt-3"
                >
                  {onRequestPayment && (
                    <button
                      onClick={onRequestPayment}
                      className={`flex-1 py-2 rounded-xl text-xs font-bold text-white ${config.dot} transition-opacity hover:opacity-90 shadow-sm`}
                    >
                      💳 Pagar Conta
                    </button>
                  )}
                  <button
                    onClick={onNewOrder}
                    className="flex-1 py-2 rounded-xl text-xs font-bold bg-white/70 text-foreground hover:bg-white/90 transition-colors"
                  >
                    + Novo Pedido
                  </button>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.div>
    </AnimatePresence>
  );
};

export default FloatingOrderStatus;
