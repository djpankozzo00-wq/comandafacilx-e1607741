import { useState, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useRealtimeOrders, useMenuItems, isEstablishmentActive, type Establishment } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import {
  UtensilsCrossed, Plus, Minus, ShoppingCart, ArrowLeft, AlertTriangle,
  CreditCard, Banknote, QrCode, Search, X, ChevronUp, Check,
} from "lucide-react";
import FloatingOrderStatus from "@/components/customer/FloatingOrderStatus";
import { toast } from "sonner";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { motion, AnimatePresence } from "framer-motion";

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
  const [previewImage, setPreviewImage] = useState<{ url: string; name: string; price: number } | null>(null);
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [sendingPayment, setSendingPayment] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);
  const [cartExpanded, setCartExpanded] = useState(false);
  const categoryRefs = useRef<Record<string, HTMLDivElement | null>>({});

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

  const cartItems = Object.entries(cart).map(([itemId, qty]) => {
    const item = menuItems.find((m) => m.id === itemId);
    return { item, qty, itemId };
  }).filter((c) => c.item);

  const sendOrder = async () => {
    if (!selectedTable || cartCount === 0) return;
    setSending(true);
    try {
      const { data: order, error: orderError } = await supabase
        .from("orders")
        .insert({ table_id: selectedTable, status: "preparando", establishment_id: estId, notes: orderNotes.trim() || "" })
        .select()
        .single();

      if (orderError) { toast.error("Erro ao criar pedido: " + orderError.message); return; }

      const items = Object.entries(cart).map(([itemId, qty]) => {
        const menuItem = menuItems.find((m) => m.id === itemId)!;
        return { order_id: order.id, menu_item_id: itemId, quantity: qty, unit_price: menuItem.price };
      });
      const { error: itemsError } = await supabase.from("order_items").insert(items);
      if (itemsError) { toast.error("Erro ao adicionar itens: " + itemsError.message); return; }

      await supabase.from("restaurant_tables").update({ status: "ocupada" }).eq("id", selectedTable);

      setCurrentOrderId(order.id);
      setCart({});
      setOrderNotes("");
      setCartExpanded(false);
      toast.success("🎉 Pedido enviado com sucesso!");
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
      toast.success(`✅ Pagamento via ${method === "pix" ? "Pix" : method === "cartao" ? "Cartão" : "Dinheiro"} solicitado!`);
      setPaymentDialogOpen(false);
    } catch {
      toast.error("Erro ao solicitar pagamento.");
    } finally {
      setSendingPayment(false);
    }
  };

  const scrollToCategory = (cat: string) => {
    setActiveCategory(cat);
    categoryRefs.current[cat]?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const availableItems = menuItems.filter((m) => m.available);
  const categories = [...new Set(availableItems.map((m) => m.category))];
  const filteredItems = searchQuery
    ? availableItems.filter((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.category.toLowerCase().includes(searchQuery.toLowerCase()))
    : availableItems;

  if (estLoading || tablesLoading || menuLoading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-3">
        <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center">
          <UtensilsCrossed className="h-8 w-8 text-primary animate-pulse" />
        </div>
        <p className="text-sm text-muted-foreground">Carregando cardápio...</p>
      </div>
    );
  }

  if (!estId || !estData) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-10 w-10 text-destructive" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-foreground">Link Inválido</h2>
          <p className="text-muted-foreground mt-2 leading-relaxed">Este link não está associado a nenhum estabelecimento.</p>
        </div>
      </div>
    );
  }

  if (blocked) {
    const whatsappUrl = `https://wa.me/557799927624?text=${encodeURIComponent(`Olá! O estabelecimento "${estData?.name || ""}" está fora do ar. Poderia verificar?`)}`;
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-sm">
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-10 w-10 text-destructive" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-foreground">Temporariamente Indisponível</h2>
          <p className="text-muted-foreground mt-2">Este estabelecimento está fora do ar no momento.</p>
          <a href={whatsappUrl} target="_blank" rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-6 bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-3 px-6 rounded-xl transition-colors text-base shadow">
            Falar com Suporte
          </a>
        </div>
      </div>
    );
  }

  // === Table selection screen ===
  if (step === "select-table") {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-card border-b border-border p-6 text-center">
          <div className="w-14 h-14 bg-primary/10 rounded-2xl flex items-center justify-center mx-auto mb-3">
            <UtensilsCrossed className="h-7 w-7 text-primary" />
          </div>
          <h1 className="font-heading font-bold text-2xl text-foreground">{estData.name}</h1>
          <p className="text-muted-foreground mt-1">Selecione sua mesa para começar</p>
        </div>
        <div className="container mx-auto px-4 py-6 max-w-md">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {tables.map((table) => (
              <motion.button
                key={table.id}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => handleSelectTable(table.id, table.table_number)}
                className="rounded-xl border-2 border-border bg-card p-5 flex flex-col items-center gap-1 hover:border-primary hover:bg-primary/5 transition-all shadow-sm"
              >
                <span className="font-heading font-bold text-2xl text-foreground">{table.table_number}</span>
                <span className="text-xs text-muted-foreground">Mesa</span>
              </motion.button>
            ))}
          </div>
          {tables.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <p>Nenhuma mesa disponível no momento.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // === Menu screen ===
  const displayCategories = searchQuery
    ? [...new Set(filteredItems.map((m) => m.category))]
    : categories;

  return (
    <div className="min-h-screen bg-background" style={{ paddingBottom: cartCount > 0 ? "160px" : "24px" }}>
      {/* Sticky header */}
      <div className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="flex items-center gap-3 px-4 py-3">
          {!preselectedTable && (
            <Button variant="ghost" size="icon" className="flex-shrink-0" onClick={() => setStep("select-table")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
          )}
          <div className="flex items-center gap-2 flex-1 min-w-0">
            <UtensilsCrossed className="h-5 w-5 text-primary flex-shrink-0" />
            <div className="min-w-0">
              <p className="font-heading font-bold text-foreground text-sm truncate">Mesa {selectedTableNumber}</p>
              <p className="text-xs text-muted-foreground truncate">{estData.name}</p>
            </div>
          </div>
          {cartCount > 0 && (
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              className="flex items-center gap-1.5 bg-primary text-primary-foreground px-3 py-1.5 rounded-full cursor-pointer"
              onClick={() => setCartExpanded(!cartExpanded)}
            >
              <ShoppingCart className="h-3.5 w-3.5" />
              <span className="text-sm font-bold">{cartCount}</span>
            </motion.div>
          )}
        </div>

        {/* Search bar */}
        <div className="px-4 pb-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Buscar no cardápio..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-9 py-2 text-sm bg-muted rounded-lg border-0 outline-none focus:ring-2 focus:ring-primary/20 placeholder:text-muted-foreground"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2">
                <X className="h-4 w-4 text-muted-foreground" />
              </button>
            )}
          </div>
        </div>

        {/* Category tabs */}
        {!searchQuery && categories.length > 1 && (
          <div className="flex gap-2 px-4 pb-3 overflow-x-auto scrollbar-none">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => scrollToCategory(cat)}
                className={`flex-shrink-0 text-xs px-3 py-1.5 rounded-full font-medium transition-all ${
                  activeCategory === cat
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted text-muted-foreground hover:text-foreground"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Menu content */}
      <div className="container mx-auto px-4 py-4 max-w-2xl">
        {filteredItems.length === 0 ? (
          <div className="text-center py-20">
            <Search className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">Nenhum item encontrado para "{searchQuery}"</p>
          </div>
        ) : (
          displayCategories.map((cat) => {
            const catItems = filteredItems.filter((m) => m.category === cat);
            return (
              <div
                key={cat}
                ref={(el) => { categoryRefs.current[cat] = el; }}
                className="mb-6"
              >
                <div className="flex items-center gap-2 mb-3 sticky top-[120px] bg-background py-1.5 z-20">
                  <h3 className="font-heading font-bold text-foreground text-base">{cat}</h3>
                  <span className="text-xs text-muted-foreground bg-muted px-2 py-0.5 rounded-full">{catItems.length}</span>
                </div>
                <div className="space-y-2">
                  {catItems.map((item) => {
                    const qty = cart[item.id] || 0;
                    return (
                      <motion.div
                        key={item.id}
                        layout
                        className={`flex items-center gap-3 rounded-xl border transition-all duration-200 ${
                          qty > 0
                            ? "border-primary/30 bg-primary/5 shadow-sm"
                            : "border-border bg-card hover:border-border/70"
                        } p-3`}
                      >
                        {item.image_url ? (
                          <motion.img
                            src={item.image_url}
                            alt={item.name}
                            className="h-16 w-16 rounded-xl object-cover flex-shrink-0 cursor-pointer"
                            loading="lazy"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setPreviewImage({ url: item.image_url!, name: item.name, price: item.price })}
                          />
                        ) : (
                          <div className="h-16 w-16 rounded-xl bg-muted flex-shrink-0 flex items-center justify-center">
                            <UtensilsCrossed className="h-6 w-6 text-muted-foreground/40" />
                          </div>
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-foreground text-sm">{item.name}</p>
                          <p className="text-primary font-bold text-base mt-0.5">R$ {item.price.toFixed(2)}</p>
                        </div>
                        <div className="flex items-center gap-2 flex-shrink-0">
                          <AnimatePresence>
                            {qty > 0 && (
                              <motion.div
                                initial={{ opacity: 0, scale: 0.5 }}
                                animate={{ opacity: 1, scale: 1 }}
                                exit={{ opacity: 0, scale: 0.5 }}
                                className="flex items-center gap-2"
                              >
                                <button
                                  onClick={() => updateCart(item.id, -1)}
                                  className="w-8 h-8 rounded-full border border-border bg-card flex items-center justify-center hover:bg-muted transition-colors"
                                >
                                  <Minus className="h-3.5 w-3.5 text-foreground" />
                                </button>
                                <span className="w-6 text-center font-bold text-foreground text-sm">{qty}</span>
                              </motion.div>
                            )}
                          </AnimatePresence>
                          <button
                            onClick={() => updateCart(item.id, 1)}
                            className="w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center hover:bg-primary/90 transition-colors shadow-sm"
                          >
                            <Plus className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            );
          })
        )}

        {/* Order notes — shown when cart has items */}
        {cartCount > 0 && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            className="mb-4"
          >
            <h3 className="font-heading font-semibold text-foreground text-sm mb-2 flex items-center gap-1.5">
              📝 Observações <span className="text-xs text-muted-foreground font-normal">(opcional)</span>
            </h3>
            <Textarea
              placeholder="Ex: Sem cebola, bem passado, alergia a amendoim..."
              value={orderNotes}
              onChange={(e) => setOrderNotes(e.target.value)}
              className="resize-none bg-card"
              rows={3}
            />
          </motion.div>
        )}
      </div>

      {/* Floating cart bar */}
      <AnimatePresence>
        {cartCount > 0 && (
          <motion.div
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-0 left-0 right-0 z-50"
          >
            {/* Cart details expandable */}
            <AnimatePresence>
              {cartExpanded && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="bg-card border-t border-border overflow-hidden"
                >
                  <div className="container mx-auto px-4 py-3 max-w-2xl">
                    <div className="flex items-center justify-between mb-2">
                      <p className="font-semibold text-foreground text-sm">Seu pedido</p>
                      <button onClick={() => setCartExpanded(false)}>
                        <ChevronUp className="h-4 w-4 text-muted-foreground" />
                      </button>
                    </div>
                    <div className="space-y-1.5 max-h-48 overflow-y-auto">
                      {cartItems.map(({ item, qty, itemId }) => item && (
                        <div key={itemId} className="flex items-center justify-between text-sm">
                          <div className="flex items-center gap-2">
                            <span className="w-5 h-5 bg-primary/10 text-primary rounded-full text-xs font-bold flex items-center justify-center">{qty}</span>
                            <span className="text-foreground">{item.name}</span>
                          </div>
                          <span className="text-muted-foreground">R$ {(item.price * qty).toFixed(2)}</span>
                        </div>
                      ))}
                    </div>
                    <div className="border-t border-border mt-2 pt-2 flex justify-between font-bold text-sm">
                      <span>Total</span>
                      <span className="text-primary">R$ {cartTotal.toFixed(2)}</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="bg-card border-t border-border p-4 shadow-lg">
              <div className="container mx-auto max-w-2xl">
                <button
                  onClick={() => setCartExpanded(!cartExpanded)}
                  className="flex items-center justify-between w-full mb-3 text-sm"
                >
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <ShoppingCart className="h-4 w-4" />
                    {cartCount} {cartCount === 1 ? "item" : "itens"}
                  </span>
                  <span className="font-bold text-foreground">R$ {cartTotal.toFixed(2)}</span>
                </button>
                <Button
                  variant="cta"
                  className="w-full h-12 text-base font-bold gap-2"
                  onClick={sendOrder}
                  disabled={sending}
                >
                  {sending ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Enviando pedido...
                    </>
                  ) : (
                    <>
                      <Check className="h-5 w-5" />
                      Confirmar Pedido
                    </>
                  )}
                </Button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Order tracking */}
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
        <DialogContent className="sm:max-w-sm p-0 overflow-hidden bg-card border-border">
          {previewImage && (
            <div className="flex flex-col">
              <img src={previewImage.url} alt={previewImage.name} className="w-full max-h-72 object-cover" />
              <div className="p-4">
                <p className="font-heading font-bold text-foreground text-lg">{previewImage.name}</p>
                <p className="text-primary font-bold text-xl mt-0.5">R$ {previewImage.price.toFixed(2)}</p>
                <Button
                  variant="cta"
                  className="w-full mt-4 gap-2"
                  onClick={() => {
                    const item = menuItems.find((m) => m.name === previewImage.name);
                    if (item) updateCart(item.id, 1);
                    setPreviewImage(null);
                    toast.success(`${previewImage.name} adicionado!`);
                  }}
                >
                  <Plus className="h-4 w-4" /> Adicionar ao Pedido
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Payment method dialog */}
      <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <div className="text-center mb-5">
            <h3 className="font-heading font-bold text-foreground text-xl">Forma de Pagamento</h3>
            <p className="text-sm text-muted-foreground mt-1">Total: <span className="font-bold text-foreground">R$ {cartTotal > 0 ? cartTotal.toFixed(2) : "—"}</span></p>
          </div>
          <div className="space-y-3">
            {[
              { method: "cartao", label: "Cartão", icon: CreditCard, color: "text-blue-600", bg: "bg-blue-50 border-blue-200 hover:bg-blue-100" },
              { method: "pix", label: "Pix", icon: QrCode, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200 hover:bg-emerald-100" },
              { method: "dinheiro", label: "Dinheiro", icon: Banknote, color: "text-amber-600", bg: "bg-amber-50 border-amber-200 hover:bg-amber-100" },
            ].map(({ method, label, icon: Icon, color, bg }) => (
              <motion.button
                key={method}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className={`w-full flex items-center gap-4 p-4 rounded-xl border-2 transition-all ${bg} ${sendingPayment ? "opacity-50 cursor-not-allowed" : ""}`}
                disabled={sendingPayment}
                onClick={() => handlePaymentMethod(method)}
              >
                <div className={`w-10 h-10 rounded-full bg-white flex items-center justify-center shadow-sm`}>
                  <Icon className={`h-5 w-5 ${color}`} />
                </div>
                <span className={`font-bold text-base ${color}`}>{label}</span>
              </motion.button>
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CustomerPage;
