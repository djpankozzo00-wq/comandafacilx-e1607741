import { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useRealtimeOrders, useMenuItems, type MenuItem } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  UtensilsCrossed,
  ArrowLeft,
  CreditCard,
  ClipboardList,
  Settings,
  Plus,
  Trash2,
  Link as LinkIcon,
  Copy,
} from "lucide-react";
import { toast } from "sonner";

type AdminTab = "mesas" | "cardapio";

const statusConfig = {
  livre: { bg: "border-success/30 bg-success/5", dot: "bg-success", label: "Livre" },
  ocupada: { bg: "border-warning/30 bg-warning/5", dot: "bg-warning", label: "Ocupada" },
  aberta: { bg: "border-primary/30 bg-primary/5", dot: "bg-primary", label: "Conta Aberta" },
};

const Dashboard = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const tableCountParam = searchParams.get("mesas");

  const { tables, loading: tablesLoading, refetch: refetchTables } = useRealtimeTables();
  const { orders, orderItems } = useRealtimeOrders();
  const { items: menuItems, refetch: refetchMenu } = useMenuItems();

  const [activeTab, setActiveTab] = useState<AdminTab>("mesas");
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);

  // Menu management state
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Geral");

  // Initialize tables if coming from setup
  useEffect(() => {
    if (tableCountParam && tables.length === 0 && !tablesLoading) {
      const count = parseInt(tableCountParam);
      if (count > 0) {
        initTables(count);
      }
    }
  }, [tableCountParam, tables.length, tablesLoading]);

  const initTables = async (count: number) => {
    const tablesToInsert = Array.from({ length: count }, (_, i) => ({
      table_number: i + 1,
      status: "livre",
    }));
    await supabase.from("restaurant_tables").insert(tablesToInsert);
    refetchTables();
  };

  const getTableOrderInfo = (tableId: string) => {
    const tableOrders = orders.filter((o) => o.table_id === tableId);
    const items = orderItems.filter((oi) =>
      tableOrders.some((o) => o.id === oi.order_id)
    );
    const total = items.reduce((sum, oi) => sum + oi.unit_price * oi.quantity, 0);

    const itemDetails = items.map((oi) => {
      const menuItem = menuItems.find((m) => m.id === oi.menu_item_id);
      return {
        name: menuItem?.name || "Item",
        quantity: oi.quantity,
        unitPrice: oi.unit_price,
        total: oi.unit_price * oi.quantity,
      };
    });

    return { total, items: itemDetails, orderIds: tableOrders.map((o) => o.id) };
  };

  const handleCloseTable = async () => {
    if (!selectedTableId) return;
    const { orderIds } = getTableOrderInfo(selectedTableId);

    // Mark orders as closed
    for (const orderId of orderIds) {
      await supabase.from("orders").update({ status: "fechado" }).eq("id", orderId);
    }

    // Set table to livre
    await supabase
      .from("restaurant_tables")
      .update({ status: "livre" })
      .eq("id", selectedTableId);

    setCloseDialogOpen(false);
    setSelectedTableId(null);
    toast.success("Mesa fechada com sucesso!");
  };

  const handleAddMenuItem = async () => {
    if (!newItemName.trim() || !newItemPrice) return;
    const price = parseFloat(newItemPrice);
    if (isNaN(price) || price <= 0) {
      toast.error("Preço inválido.");
      return;
    }

    await supabase.from("menu_items").insert({
      name: newItemName.trim(),
      price,
      category: newItemCategory.trim() || "Geral",
      available: true,
    });

    setNewItemName("");
    setNewItemPrice("");
    setNewItemCategory("Geral");
    refetchMenu();
    toast.success("Item adicionado!");
  };

  const handleDeleteMenuItem = async (id: string) => {
    await supabase.from("menu_items").delete().eq("id", id);
    refetchMenu();
    toast.success("Item removido!");
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    await supabase
      .from("menu_items")
      .update({ available: !item.available })
      .eq("id", item.id);
    refetchMenu();
  };

  const customerLink = `${window.location.origin}/cliente`;

  const copyLink = () => {
    navigator.clipboard.writeText(customerLink);
    toast.success("Link copiado!");
  };

  const occupiedCount = tables.filter((t) => t.status !== "livre").length;
  const totalRevenue = tables.reduce((sum, t) => getTableOrderInfo(t.id).total, 0);

  const selectedTableData = tables.find((t) => t.id === selectedTableId);

  if (tablesLoading) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <UtensilsCrossed className="h-10 w-10 text-primary animate-pulse-dot" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <UtensilsCrossed className="h-5 w-5 text-primary" />
            <span className="font-heading font-bold text-foreground">Painel Admin</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden sm:inline text-muted-foreground">
              <span className="font-semibold text-foreground">{occupiedCount}</span> ocupadas
            </span>
            <span className="text-muted-foreground">
              Total: <span className="font-semibold text-primary">R$ {totalRevenue.toFixed(2)}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Tabs */}
      <div className="container mx-auto px-4 pt-4">
        <div className="flex gap-2 mb-4">
          <Button
            variant={activeTab === "mesas" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("mesas")}
          >
            <ClipboardList className="h-4 w-4 mr-1" /> Mesas
          </Button>
          <Button
            variant={activeTab === "cardapio" ? "default" : "outline"}
            size="sm"
            onClick={() => setActiveTab("cardapio")}
          >
            <Settings className="h-4 w-4 mr-1" /> Cardápio
          </Button>
          <Button variant="outline" size="sm" onClick={copyLink} className="ml-auto">
            <LinkIcon className="h-4 w-4 mr-1" /> Link Clientes
          </Button>
        </div>

        {activeTab === "mesas" && (
          <>
            {/* Legend */}
            <div className="flex flex-wrap gap-4 text-xs mb-4">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-success" /> Livre
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-warning" /> Ocupada
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-primary" /> Conta Aberta
              </span>
            </div>

            {/* Table Grid */}
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {tables.map((table) => {
                const cfg = statusConfig[table.status as keyof typeof statusConfig] || statusConfig.livre;
                const info = getTableOrderInfo(table.id);
                return (
                  <button
                    key={table.id}
                    onClick={() => {
                      if (table.status !== "livre") {
                        setSelectedTableId(table.id);
                        setCloseDialogOpen(true);
                      }
                    }}
                    className={`relative rounded-xl border-2 ${cfg.bg} p-4 flex flex-col items-center gap-1 transition-all duration-300 hover:scale-105 hover:shadow-card-hover cursor-pointer`}
                  >
                    <span className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${cfg.dot} animate-pulse-dot`} />
                    <span className="font-heading font-bold text-foreground text-sm">
                      Mesa {table.table_number}
                    </span>
                    <span className="text-[10px] text-muted-foreground">{cfg.label}</span>
                    {info.total > 0 && (
                      <span className="text-xs font-bold text-primary mt-1">
                        R$ {info.total.toFixed(2)}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {tables.length === 0 && (
              <div className="text-center py-10">
                <p className="text-muted-foreground">Configurando mesas...</p>
              </div>
            )}
          </>
        )}

        {activeTab === "cardapio" && (
          <div className="space-y-6">
            {/* Add new item */}
            <div className="bg-card rounded-xl p-6 shadow-card">
              <h3 className="font-heading font-semibold text-foreground mb-4">Adicionar Item</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Nome</Label>
                  <Input
                    placeholder="Ex: Hambúrguer"
                    value={newItemName}
                    onChange={(e) => setNewItemName(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Preço (R$)</Label>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="25.00"
                    value={newItemPrice}
                    onChange={(e) => setNewItemPrice(e.target.value)}
                  />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Categoria</Label>
                  <Input
                    placeholder="Geral"
                    value={newItemCategory}
                    onChange={(e) => setNewItemCategory(e.target.value)}
                  />
                </div>
                <div className="flex items-end">
                  <Button variant="cta" className="w-full" onClick={handleAddMenuItem}>
                    <Plus className="h-4 w-4 mr-1" /> Adicionar
                  </Button>
                </div>
              </div>
            </div>

            {/* Menu list */}
            <div className="bg-card rounded-xl p-6 shadow-card">
              <h3 className="font-heading font-semibold text-foreground mb-4">Itens do Cardápio</h3>
              {menuItems.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhum item cadastrado.</p>
              ) : (
                <div className="space-y-2">
                  {menuItems.map((item) => (
                    <div
                      key={item.id}
                      className={`flex items-center justify-between rounded-lg border border-border p-3 ${
                        !item.available ? "opacity-50" : ""
                      }`}
                    >
                      <div>
                        <p className="font-medium text-foreground text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {item.category} • R$ {item.price.toFixed(2)}
                        </p>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleToggleAvailability(item)}
                        >
                          {item.available ? "Desativar" : "Ativar"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-primary"
                          onClick={() => handleDeleteMenuItem(item.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Close Table Dialog */}
      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" />
              Mesa {selectedTableData?.table_number} — Detalhes
            </DialogTitle>
            <DialogDescription>Itens consumidos nesta mesa.</DialogDescription>
          </DialogHeader>

          {selectedTableId && (() => {
            const info = getTableOrderInfo(selectedTableId);
            return (
              <div className="space-y-2 mt-2">
                {info.items.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Nenhum item registrado.</p>
                ) : (
                  info.items.map((item, i) => (
                    <div key={i} className="flex justify-between text-sm">
                      <span className="text-foreground">
                        {item.quantity}x {item.name}
                      </span>
                      <span className="text-muted-foreground">R$ {item.total.toFixed(2)}</span>
                    </div>
                  ))
                )}
                <div className="border-t border-border pt-3 flex justify-between font-bold">
                  <span className="text-foreground">Total</span>
                  <span className="text-primary text-lg">R$ {info.total.toFixed(2)}</span>
                </div>
              </div>
            );
          })()}

          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" onClick={() => setCloseDialogOpen(false)}>
              Voltar
            </Button>
            <Button variant="cta" onClick={handleCloseTable}>
              Fechar Conta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
