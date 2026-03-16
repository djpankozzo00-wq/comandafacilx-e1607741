import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useRealtimeOrders, useMenuItems, isEstablishmentActive, type Establishment } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { UtensilsCrossed, Plus, Minus, ShoppingCart, ArrowLeft, AlertTriangle, CreditCard, Banknote, QrCode } from "lucide-react";
import FloatingOrderStatus from "@/components/customer/FloatingOrderStatus";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";

const CustomerPage = () => {
  const [searchParams] = useSearchParams();
  const estId = searchParams.get("est");
  const preselectedTable = searchParams.get("mesa");

  const [estData, setEstData] = useState<Establishment | null>(null);
  const [estLoading, setEstLoading] = useState(true);
  const [blocked, setBlocked] = useState(false);

  // Active session tracking
  useEffect(() => {
    if (!estId) return;
    const sessionKey = sessionStorage.getItem("customer_session_key") || crypto.randomUUID();
    sessionStorage.setItem("customer_session_key", sessionKey);

    const ping = async () => {
      await supabase.from("active_sessions").upsert(
        { session_key: sessionKey, establishment_id: estId, page: "customer", last_seen_at: new Date().toISOString() },
        { onConflict: "session_key" }
      );
    };
    ping();
    const interval = setInterval(ping, 10000);
    return () => {
      clearInterval(interval);
      supabase.from("active_sessions").delete().eq("session_key", sessionKey).then(() => {});
    };
  }, [estId]);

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
  const [orderNotes, setOrderNotes] = useState("");
  const [sending, setSending] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState<string | null>(null);
  const [step, setStep] = useState<"select-table" | "menu">(preselectedTable ? "menu" : "select-table");
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [sendingPayment, setSendingPayment] = useState(false);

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
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({ table_id: selectedTable, status: "preparando", establishment_id: estId, notes: orderNotes.trim() || "" })
        .select()
        .single();

      if (orderError) {
        toast.error("Erro ao criar pedido: " + orderError.message);
        return;
      }

      const items = Object.entries(cart).map(([itemId, qty]) => {
        const menuItem = menuItems.find((m) => m.id === itemId)!;
        return { order_id: order.id, menu_item_id: itemId, quantity: qty, unit_price: menuItem.price };
      });
      const { error: itemsError } = await supabase.from("order_items").insert(items);
      if (itemsError) {
        toast.error("Erro ao adicionar itens: " + itemsError.message);
        return;
      }

      await supabase.from("restaurant_tables").update({ status: "ocupada" }).eq("id", selectedTable);

      setCurrentOrderId(order.id);
      setCart({});
      setOrderNotes("");
      toast.success("Pedido enviado!");
    } catch (err: any) {
      toast.error("Erro ao enviar pedido: " + (err?.message || "erro desconhecido"));
    } finally {
      setSending(false);
    }
  };

  const handlePaymentMethod = async (method: string) => {
    if (!currentOrderId) return;
    setSendingPayment(true);
    try {
      await supabase.from("orders").update({ payment_method: method, status: "aberta" }).eq("id", currentOrderId);
      if (selectedTable) {
        await supabase.from("restaurant_tables").update({ status: "aberta" }).eq("id", selectedTable);
      }
      toast.success(`Pagamento via ${method === "pix" ? "Pix" : method === "cartao" ? "Cartão" : "Dinheiro"} solicitado!`);
      setPaymentDialogOpen(false);
    } catch {
      toast.error("Erro ao solicitar pagamento.");
    } finally {
      setSendingPayment(false);
    }
  };

  const currentOrder = currentOrderId ? orders.find(o => o.id === currentOrderId) : null;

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
    const whatsappUrl = `https://wa.me/557799927624?text=${encodeURIComponent(`Olá! O estabelecimento "${estData?.name || ""}" está fora do ar. Poderia verificar?`)}`;
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center">
          <AlertTriangle className="h-16 w-16 text-primary mx-auto" />
          <h2 className="font-heading font-bold text-2xl text-foreground mt-4">Fora do Ar</h2>
          <p className="text-muted-foreground mt-2">Este estabelecimento está temporariamente indisponível.</p>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-6 bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-3 px-6 rounded-xl transition-colors text-base">
            Falar com Suporte
          </a>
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
                    <div key={item.id} className="flex items-center gap-3 rounded-xl border border-border p-3">
                      {item.image_url && (
                        <img src={item.image_url} alt={item.name}
                          className="h-16 w-16 rounded-lg object-cover flex-shrink-0 cursor-pointer active:scale-95 transition-transform"
                          loading="lazy" onClick={() => setPreviewImage({ url: item.image_url!, name: item.name })} />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground truncate">{item.name}</p>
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

        {/* Observation / Notes area */}
        {cartCount > 0 && (
          <div className="mb-6">
            <h3 className="font-heading font-semibold text-foreground text-sm mb-2">Observações</h3>
            <Textarea
              placeholder="Ex: Sem cebola, bem passado, alergia a amendoim..."
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              className="resize-none"
              rows={3}
            />
          </div>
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

      {currentOrderId && selectedTableNumber && (
        <FloatingOrderStatus
          orderId={currentOrderId}
          tableNumber={selectedTableNumber}
          onClose={() => setCurrentOrderId(null)}
          onNewOrder={() => { setCurrentOrderId(null); setCart({}); setOrderNotes(""); }}
          onRequestPayment={() => setPaymentDialogOpen(true)}
        />
      )}

      {/* Image preview dialog */}
      <Dialog open={!!previewImage} onOpenChange={() => setPreviewImage(null)}>
        <DialogContent className="sm:max-w-lg p-2 bg-card border-border">
          {previewImage && (
            <div className="flex flex-col items-center gap-3">
              <img src={previewImage.url} alt={previewImage.name} className="w-full max-h-[70vh] object-contain rounded-lg" />
              <p className="font-heading font-semibold text-foreground text-center">{previewImage.name}</p>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment method dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <div className="text-center mb-4">
            <h3 className="font-heading font-bold text-foreground text-lg">Forma de Pagamento</h3>
            <p className="text-sm text-muted-foreground mt-1">Como deseja pagar?</p>
          </div>
          <div className="space-y-3">
            <Button variant="outline" className="w-full h-14 justify-start gap-3 text-base" disabled={sendingPayment}
              onClick={() => handlePaymentMethod("cartao")}>
              <CreditCard className="h-6 w-6 text-primary" />
              <span className="font-semibold text-foreground">Cartão</span>
            </Button>
            <Button variant="outline" className="w-full h-14 justify-start gap-3 text-base" disabled={sendingPayment}
              onClick={() => handlePaymentMethod("pix")}>
              <QrCode className="h-6 w-6 text-success" />
              <span className="font-semibold text-foreground">Pix</span>
            </Button>
            <Button variant="outline" className="w-full h-14 justify-start gap-3 text-base" disabled={sendingPayment}
              onClick={() => handlePaymentMethod("dinheiro")}>
              <Banknote className="h-6 w-6 text-warning" />
              <span className="font-semibold text-foreground">Dinheiro</span>
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerPage;
