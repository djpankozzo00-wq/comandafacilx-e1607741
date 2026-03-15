import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useRealtimeOrders, useMenuItems, isEstablishmentActive, type Establishment } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed, Plus, Minus, ShoppingCart, ArrowLeft, AlertTriangle } from "lucide-react";
import FloatingOrderStatus from "@/components/customer/FloatingOrderStatus";
import { toast } from "sonner";

const CustomerPage = () => {
  const [searchParams] = useSearchParams();
  const estId = searchParams.get("est");
  const preselectedTable = searchParams.get("mesa");

  const [estData, setEstData] = useState<Establishment | null>(null);
  const [estLoading, setEstLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    if (!estId) { setEstLoading(false); return; }
    const fetchEst = async () => {
      const { data } = await supabase.from("establishments").select("*").eq("id", estId).single();
      if (data) {
        const est = data as Establishment;
        setEstData(est);
        if (!isEstablishmentActive(est)) setBlocked(true);
      }
      setEstLoading(false);
    };
    fetchEst();

    const channel = supabase
      .channel("cust-est-" + estId)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "establishments", filter: `id=eq.${estId}` }, (payload) => {
        const updated = payload.new as Establishment;
        setEstData(updated);
        setBlocked(!isEstablishmentActive(updated));
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [estId]);

  const { tables, loading: tablesLoading } = useRealtimeTables(estId || undefined);
  const { items: menuItems, loading: menuLoading } = useMenuItems(estId || undefined);
  const { orders } = useRealtimeOrders(estId || undefined);

  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(
    preselectedTable ? parseInt(preselectedTable) : null
  );
  const [cart, setCart] = useState<Record<string, number>>({});
  const [sending, setSending] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [step, setStep] = useState<"select-table" | "menu" | "tracking">(preselectedTable ? "menu" : "select-table");

  // Set preselected table via useEffect to avoid setState during render
  useEffect(() => {
    if (preselectedTable && !selectedTable && tables.length > 0) {
      const found = tables.find((t) => t.table_number === parseInt(preselectedTable));
      if (found) setSelectedTable(found.id);
    }
  }, [preselectedTable, tables, selectedTable]);

  const handleSelectTable = (tableId: string, tableNumber: number) => {
    setSelectedTable(tableId);
    setSelectedTableNumber(tableNumber);
    setStep("menu");
  };

  const updateCart = (itemId: string, delta: number) => {
    setCart((prev) => {
      const newQty = Math.max(0, (prev[itemId] || 0) + delta);
      if (newQty === 0) { const { [itemId]: _, ...rest } = prev; return rest; }
      return { ...prev, [itemId]: newQty };
    });
  };

  const cartTotal = Object.entries(cart).reduce((sum, [itemId, qty]) => {
    const item = menuItems.find((m) => m.id === itemId);
    return sum + (item ? item.price * qty : 0);
  }, 0);
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);

  const sendOrder = async () => {
    if (!selectedTable || cartCount === 0) return;
    setSending(true);
    try {
      // Create order
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({ table_id: selectedTable, status: "preparando", establishment_id: estId })
        .select()
        .single();

      if (orderError) {
        console.error("Order error:", orderError);
        toast.error("Erro ao criar pedido: " + orderError.message);
        return;
      }

      // Create order items
      const items = Object.entries(cart).map(([itemId, qty]) => {
        const menuItem = menuItems.find((m) => m.id === itemId)!;
        return { order_id: order.id, menu_item_id: itemId, quantity: qty, unit_price: menuItem.price };
      });
      const { error: itemsError } = await supabase.from("order_items").insert(items);
      if (itemsError) {
        console.error("Items error:", itemsError);
        toast.error("Erro ao adicionar itens: " + itemsError.message);
        return;
      }

      // Update table status
      const { error: tableError } = await supabase.from("restaurant_tables").update({ status: "ocupada" }).eq("id", selectedTable);
      if (tableError) console.error("Table update error:", tableError);

      setCurrentOrderId(order.id);
      setStep("tracking");
      setCart({});
      toast.success("Pedido enviado!");
    } catch (err: any) {
      console.error("Send order error:", err);
      toast.error("Erro ao enviar pedido: " + (err?.message || "erro desconhecido"));
    } finally {
      setSending(false);
    }
  };

  // Get current order status from realtime orders
  const currentOrder = currentOrderId ? orders.find(o => o.id === currentOrderId) : null;
  // Also check if table has any active orders for status display
  const tableActiveOrders = selectedTable ? orders.filter(o => o.table_id === selectedTable && !["fechado"].includes(o.status)) : [];
  const latestOrder = currentOrder || (tableActiveOrders.length > 0 ? tableActiveOrders[tableActiveOrders.length - 1] : null);

  if (estLoading || tablesLoading || menuLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <UtensilsCrossed className="h-10 w-10 text-primary mx-auto animate-pulse-dot" />
      </div>
    );
  }

  if (!estId || !estData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-primary mx-auto" />
          <h2 className="font-heading font-bold text-2xl text-foreground mt-4">Link Inválido</h2>
          <p className="text-muted-foreground mt-2">Este link não está associado a nenhum estabelecimento.</p>
        </div>
      </div>
    );
  }

  if (blocked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-primary mx-auto" />
          <h2 className="font-heading font-bold text-2xl text-foreground mt-4">Fora do Ar</h2>
          <p className="text-muted-foreground mt-2">Este estabelecimento está temporariamente indisponível.</p>
        </div>
      </div>
    );
  }

  const availableItems = menuItems.filter((m) => m.available);
  const categories = [...new Set(availableItems.map((m) => m.category))];

  if (step === "select-table") {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-card border-b border-border p-4 text-center">
          <UtensilsCrossed className="h-8 w-8 text-primary mx-auto" />
          <h1 className="font-heading font-bold text-xl text-foreground mt-2">{estData.name}</h1>
          <p className="text-sm text-muted-foreground">Selecione sua mesa</p>
        </div>
        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {tables.map((table) => (
              <button key={table.id} onClick={() => handleSelectTable(table.id, table.table_number)}
                className="rounded-xl border-2 border-border p-6 flex flex-col items-center gap-1 hover:border-primary hover:bg-primary/5 transition-all">
                <span className="font-heading font-bold text-2xl text-foreground">{table.table_number}</span>
                <span className="text-xs text-muted-foreground">Mesa</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (step === "tracking") {
    const orderStatus = latestOrder?.status || "preparando";
    const isPreparing = orderStatus === "preparando";
    const isOnTheWay = orderStatus === "a_caminho";
    const isDelivered = orderStatus === "entregue";

    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-sm w-full">
          {isPreparing && (
            <>
              <div className="relative mx-auto w-24 h-24 mb-6">
                <div className="absolute inset-0 rounded-full border-4 border-warning/30 animate-ping" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Clock className="h-12 w-12 text-warning" />
                </div>
              </div>
              <h2 className="font-heading font-bold text-2xl text-foreground">Preparando Seu Pedido</h2>
              <p className="text-lg text-warning font-semibold mt-2 animate-pulse">AGUARDE</p>
              <p className="text-sm text-muted-foreground mt-4">Mesa {selectedTableNumber} — {estData.name}</p>
            </>
          )}
          {isOnTheWay && (
            <>
              <div className="relative mx-auto w-24 h-24 mb-6">
                <div className="absolute inset-0 rounded-full border-4 border-success/30 animate-ping" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <Truck className="h-12 w-12 text-success" />
                </div>
              </div>
              <h2 className="font-heading font-bold text-2xl text-foreground">Concluído</h2>
              <p className="text-lg text-success font-semibold mt-2 animate-pulse">A CAMINHO</p>
              <p className="text-sm text-muted-foreground mt-4">Mesa {selectedTableNumber} — {estData.name}</p>
            </>
          )}
          {isDelivered && (
            <>
              <CheckCircle className="h-16 w-16 text-success mx-auto mb-4" />
              <h2 className="font-heading font-bold text-2xl text-foreground">Pedido Entregue!</h2>
              <p className="text-sm text-muted-foreground mt-2">Mesa {selectedTableNumber} — Bom apetite!</p>
            </>
          )}
          <Button variant="cta" size="xl" className="mt-8 w-full" onClick={() => { setCurrentOrderId(null); setStep("menu"); }}>
            Fazer Novo Pedido
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-24">
      <div className="bg-card border-b border-border sticky top-0 z-40 p-4">
        <div className="flex items-center gap-3">
          {!preselectedTable && (
            <Button variant="ghost" size="icon" onClick={() => setStep("select-table")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <UtensilsCrossed className="h-5 w-5 text-primary" />
          <div>
            <span className="font-heading font-bold text-foreground">Mesa {selectedTableNumber}</span>
            <span className="text-xs text-muted-foreground ml-2">{estData.name}</span>
          </div>
        </div>
      </div>
      <div className="container mx-auto px-4 py-4">
        {availableItems.length === 0 ? (
          <div className="text-center py-20"><p className="text-muted-foreground">Cardápio ainda não configurado.</p></div>
        ) : (
          categories.map((cat) => (
            <div key={cat} className="mb-6">
              <h3 className="font-heading font-semibold text-foreground text-lg mb-3 sticky top-16 bg-background py-2 z-30">{cat}</h3>
              <div className="space-y-2">
                {availableItems.filter((m) => m.category === cat).map((item) => {
                  const qty = cart[item.id] || 0;
                  return (
                    <div key={item.id} className="flex items-center justify-between rounded-xl border border-border p-4">
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{item.name}</p>
                        <p className="text-sm text-primary font-semibold">R$ {item.price.toFixed(2)}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        {qty > 0 && (
                          <>
                            <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateCart(item.id, -1)}><Minus className="h-3 w-3" /></Button>
                            <span className="w-6 text-center font-semibold text-foreground">{qty}</span>
                          </>
                        )}
                        <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateCart(item.id, 1)}><Plus className="h-3 w-3" /></Button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))
        )}
      </div>
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50">
          <Button variant="cta" className="w-full h-14 text-base" onClick={sendOrder} disabled={sending}>
            <ShoppingCart className="h-5 w-5 mr-2" />
            {sending ? "Enviando..." : `Enviar Pedido (${cartCount}) — R$ ${cartTotal.toFixed(2)}`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default CustomerPage;
