import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Clock, Truck, CheckCircle, X, Wallet } from "lucide-react";

interface FloatingOrderStatusProps {
  orderId: string;
  tableNumber: number;
  onClose: () => void;
  onNewOrder: () => void;
  onRequestPayment?: () => void;
}

const statusConfig: Record<string, { icon: React.ElementType; label: string; sublabel: string; colorClass: string; pulse: boolean }> = {
  preparando: { icon: Clock, label: "Preparando", sublabel: "AGUARDE", colorClass: "text-warning", pulse: true },
  a_caminho: { icon: Truck, label: "Concluído", sublabel: "A CAMINHO", colorClass: "text-success", pulse: true },
  entregue: { icon: CheckCircle, label: "Entregue!", sublabel: "Bom apetite!", colorClass: "text-success", pulse: false },
  aberta: { icon: Wallet, label: "Conta Aberta", sublabel: "Aguardando pagamento", colorClass: "text-primary", pulse: true },
  fechado: { icon: CheckCircle, label: "Finalizado", sublabel: "Obrigado!", colorClass: "text-muted-foreground", pulse: false },
};

const FloatingOrderStatus = ({ orderId, tableNumber, onClose, onNewOrder, onRequestPayment }: FloatingOrderStatusProps) => {
  const [status, setStatus] = useState("preparando");

  useEffect(() => {
    const fetchStatus = async () => {
      const { data } = await supabase.from("orders").select("status").eq("id", orderId).single();
      if (data) setStatus(data.status);
    };

    fetchStatus();
    const interval = setInterval(fetchStatus, 3000);

    const channel = supabase
      .channel("float-order-" + orderId)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "orders", filter: `id=eq.${orderId}` }, (payload) => {
        setStatus((payload.new as any).status);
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

  return (
    <div className="fixed bottom-20 left-4 right-4 z-50 animate-in slide-in-from-bottom-4 duration-300">
      <div className="bg-card border-2 border-border rounded-2xl shadow-lg p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="relative">
              {config.pulse && (
                <div className={`absolute inset-0 rounded-full border-2 ${config.colorClass} opacity-30 animate-ping`} />
              )}
              <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                <Icon className={`h-6 w-6 ${config.colorClass}`} />
              </div>
            </div>
            <div>
              <p className="font-heading font-bold text-foreground text-sm">{config.label}</p>
              <p className={`text-xs font-semibold ${config.colorClass} ${config.pulse ? "animate-pulse" : ""}`}>
                {config.sublabel}
              </p>
              <p className="text-xs text-muted-foreground">Mesa {tableNumber}</p>
            </div>
          </div>
          <div className="flex gap-2">
            {status === "entregue" && onRequestPayment && (
              <button
                onClick={onRequestPayment}
                className="text-xs bg-primary text-primary-foreground px-3 py-1.5 rounded-lg font-semibold"
              >
                Pagar
              </button>
            )}
            {status === "entregue" && (
              <button
                onClick={onNewOrder}
                className="text-xs bg-muted text-foreground px-3 py-1.5 rounded-lg font-semibold"
              >
                Novo Pedido
              </button>
            )}
            <button onClick={onClose} className="p-1 rounded-lg hover:bg-muted transition-colors">
              <X className="h-4 w-4 text-muted-foreground" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FloatingOrderStatus;
