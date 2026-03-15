import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useMenuItems } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import { UtensilsCrossed, Plus, Minus, ShoppingCart, CheckCircle, ArrowLeft } from "lucide-react";
import { toast } from "sonner";

const CustomerPage = () => {
  const [searchParams] = useSearchParams();
  const preselectedTable = searchParams.get("mesa");

  const { tables, loading: tablesLoading } = useRealtimeTables();
  const { items: menuItems, loading: menuLoading } = useMenuItems();

  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [selectedTableNumber, setSelectedTableNumber] = useState<number | null>(
    preselectedTable ? parseInt(preselectedTable) : null
  );
  const [cart, setCart] = useState<Record<string, number>>({});
  const [orderSent, setOrderSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [step, setStep] = useState<"select-table" | "menu" | "done">(
    preselectedTable ? "menu" : "select-table"
  );

  // Auto-select table if preselected
  const handleSelectTable = (tableId: string, tableNumber: number) => {
    setSelectedTable(tableId);
    setSelectedTableNumber(tableNumber);
    setStep("menu");
  };

  // Find table id from number if preselected
  if (preselectedTable && !selectedTable && tables.length > 0) {
    const found = tables.find((t) => t.table_number === parseInt(preselectedTable));
    if (found) {
      setSelectedTable(found.id);
    }
  }

  const updateCart = (itemId: string, delta: number) => {
    setCart((prev) => {
      const newQty = Math.max(0, (prev[itemId] || 0) + delta);
      if (newQty === 0) {
        const { [itemId]: _, ...rest } = prev;
        return rest;
      }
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
        .insert({ table_id: selectedTable, status: "ativo" })
        .select()
        .single();

      if (orderError || !order) throw orderError;

      // Create order items
      const items = Object.entries(cart).map(([itemId, qty]) => {
        const menuItem = menuItems.find((m) => m.id === itemId)!;
        return {
          order_id: order.id,
          menu_item_id: itemId,
          quantity: qty,
          unit_price: menuItem.price,
        };
      });

      const { error: itemsError } = await supabase.from("order_items").insert(items);
      if (itemsError) throw itemsError;

      // Update table status
      await supabase
        .from("restaurant_tables")
        .update({ status: "aberta" })
        .eq("id", selectedTable);

      setOrderSent(true);
      setStep("done");
      setCart({});
      toast.success("Pedido enviado com sucesso!");
    } catch (err) {
      toast.error("Erro ao enviar pedido. Tente novamente.");
    } finally {
      setSending(false);
    }
  };

  const availableItems = menuItems.filter((m) => m.available);
  const categories = [...new Set(availableItems.map((m) => m.category))];

  if (tablesLoading || menuLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <UtensilsCrossed className="h-10 w-10 text-primary mx-auto animate-pulse-dot" />
          <p className="mt-4 text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  // Step 1: Select table
  if (step === "select-table") {
    return (
      <div className="min-h-screen bg-background">
        <div className="bg-card border-b border-border p-4 text-center">
          <UtensilsCrossed className="h-8 w-8 text-primary mx-auto" />
          <h1 className="font-heading font-bold text-xl text-foreground mt-2">ComandaFácil</h1>
          <p className="text-sm text-muted-foreground">Selecione sua mesa</p>
        </div>

        <div className="container mx-auto px-4 py-6">
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-3">
            {tables.map((table) => (
              <button
                key={table.id}
                onClick={() => handleSelectTable(table.id, table.table_number)}
                className="rounded-xl border-2 border-border p-6 flex flex-col items-center gap-1 hover:border-primary hover:bg-primary/5 transition-all"
              >
                <span className="font-heading font-bold text-2xl text-foreground">
                  {table.table_number}
                </span>
                <span className="text-xs text-muted-foreground">Mesa</span>
              </button>
            ))}
          </div>

          {tables.length === 0 && (
            <div className="text-center py-20">
              <p className="text-muted-foreground">Nenhuma mesa configurada ainda.</p>
              <p className="text-sm text-muted-foreground mt-2">Peça ao administrador para configurar as mesas.</p>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Step 3: Order sent
  if (step === "done") {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center">
          <CheckCircle className="h-16 w-16 text-success mx-auto" />
          <h2 className="font-heading font-bold text-2xl text-foreground mt-4">
            Pedido Enviado!
          </h2>
          <p className="text-muted-foreground mt-2">
            Mesa {selectedTableNumber} — Seu pedido foi recebido pela cozinha.
          </p>
          <Button
            variant="cta"
            size="xl"
            className="mt-8"
            onClick={() => {
              setStep("menu");
              setOrderSent(false);
            }}
          >
            Fazer Novo Pedido
          </Button>
        </div>
      </div>
    );
  }

  // Step 2: Menu & ordering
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
            <span className="text-xs text-muted-foreground ml-2">Cardápio</span>
          </div>
        </div>
      </div>

      <div className="container mx-auto px-4 py-4">
        {availableItems.length === 0 ? (
          <div className="text-center py-20">
            <p className="text-muted-foreground">Cardápio ainda não configurado.</p>
          </div>
        ) : (
          categories.map((cat) => (
            <div key={cat} className="mb-6">
              <h3 className="font-heading font-semibold text-foreground text-lg mb-3 sticky top-16 bg-background py-2 z-30">
                {cat}
              </h3>
              <div className="space-y-2">
                {availableItems
                  .filter((m) => m.category === cat)
                  .map((item) => {
                    const qty = cart[item.id] || 0;
                    return (
                      <div
                        key={item.id}
                        className="flex items-center justify-between rounded-xl border border-border p-4"
                      >
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{item.name}</p>
                          <p className="text-sm text-primary font-semibold">
                            R$ {item.price.toFixed(2)}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {qty > 0 && (
                            <>
                              <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateCart(item.id, -1)}>
                                <Minus className="h-3 w-3" />
                              </Button>
                              <span className="w-6 text-center font-semibold text-foreground">{qty}</span>
                            </>
                          )}
                          <Button variant="outline" size="icon" className="h-8 w-8" onClick={() => updateCart(item.id, 1)}>
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Cart footer */}
      {cartCount > 0 && (
        <div className="fixed bottom-0 left-0 right-0 bg-card border-t border-border p-4 z-50">
          <Button variant="cta" className="w-full h-14 text-base" onClick={sendOrder} disabled={sending}>
            <ShoppingCart className="h-5 w-5 mr-2" />
            {sending ? "Enviando..." : `Enviar Pedido (${cartCount} itens) — R$ ${cartTotal.toFixed(2)}`}
          </Button>
        </div>
      )}
    </div>
  );
};

export default CustomerPage;
