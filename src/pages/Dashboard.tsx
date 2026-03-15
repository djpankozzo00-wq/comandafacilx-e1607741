import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useRealtimeOrders, useMenuItems, type MenuItem, isEstablishmentActive, type Establishment } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  UtensilsCrossed, ArrowLeft, CreditCard, ClipboardList, Settings, Plus, Trash2, Link as LinkIcon, Copy, AlertTriangle, Clock,
} from "lucide-react";
import { toast } from "sonner";

type AdminTab = "mesas" | "cardapio";

const statusConfig = {
  livre: { bg: "border-success/30 bg-success/5", dot: "bg-success", label: "Livre" },
  ocupada: { bg: "border-warning/30 bg-warning/5", dot: "bg-warning", label: "Ocupada" },
  aberta: { bg: "border-primary/30 bg-primary/5", dot: "bg-primary", label: "Conta Aberta" },
};

const Dashboard = () => {
  const navigate = useNavigate();
  const [estId, setEstId] = useState<string | null>(null);
  const [estData, setEstData] = useState<Establishment | null>(null);
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    const id = sessionStorage.getItem("establishment_id");
    if (!id) { navigate("/"); return; }
    setEstId(id);

    // Fetch establishment data
    const fetchEst = async () => {
      const { data } = await supabase.from("establishments").select("*").eq("id", id).single();
      if (data) {
        const est = data as Establishment;
        setEstData(est);
        if (!isEstablishmentActive(est)) setBlocked(true);
      }
    };
    fetchEst();

    // Listen for changes
    const channel = supabase
      .channel("est-status-" + id)
      .on("postgres_changes", { event: "UPDATE", schema: "public", table: "establishments", filter: `id=eq.${id}` }, (payload) => {
        const updated = payload.new as Establishment;
        setEstData(updated);
        setBlocked(!isEstablishmentActive(updated));
      })
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [navigate]);

  const { tables, loading: tablesLoading, refetch: refetchTables } = useRealtimeTables(estId || undefined);
  const { orders, orderItems } = useRealtimeOrders(estId || undefined);
  const { items: menuItems, refetch: refetchMenu } = useMenuItems(estId || undefined);

  const [activeTab, setActiveTab] = useState<AdminTab>("mesas");
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Geral");

  const getTableOrderInfo = (tableId: string) => {
    const tableOrders = orders.filter((o) => o.table_id === tableId);
    const items = orderItems.filter((oi) => tableOrders.some((o) => o.id === oi.order_id));
    const total = items.reduce((sum, oi) => sum + oi.unit_price * oi.quantity, 0);
    const itemDetails = items.map((oi) => {
      const menuItem = menuItems.find((m) => m.id === oi.menu_item_id);
      return { name: menuItem?.name || "Item", quantity: oi.quantity, unitPrice: oi.unit_price, total: oi.unit_price * oi.quantity };
    });
    return { total, items: itemDetails, orderIds: tableOrders.map((o) => o.id) };
  };

  const handleCloseTable = async () => {
    if (!selectedTableId) return;
    const { orderIds } = getTableOrderInfo(selectedTableId);
    for (const orderId of orderIds) {
      await supabase.from("orders").update({ status: "fechado" }).eq("id", orderId);
    }
    await supabase.from("restaurant_tables").update({ status: "livre" }).eq("id", selectedTableId);
    setCloseDialogOpen(false);
    setSelectedTableId(null);
    toast.success("Mesa fechada!");
  };

  const handleAddMenuItem = async () => {
    if (!newItemName.trim() || !newItemPrice || !estId) return;
    const price = parseFloat(newItemPrice);
    if (isNaN(price) || price <= 0) { toast.error("Preço inválido."); return; }
    await supabase.from("menu_items").insert({
      name: newItemName.trim(), price, category: newItemCategory.trim() || "Geral", available: true, establishment_id: estId,
    });
    setNewItemName(""); setNewItemPrice(""); setNewItemCategory("Geral");
    refetchMenu();
    toast.success("Item adicionado!");
  };

  const handleDeleteMenuItem = async (id: string) => {
    await supabase.from("menu_items").delete().eq("id", id);
    refetchMenu();
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    await supabase.from("menu_items").update({ available: !item.available }).eq("id", item.id);
    refetchMenu();
  };

  const customerLink = `${window.location.origin}/cliente?est=${estId}`;
  const copyLink = () => { navigator.clipboard.writeText(customerLink); toast.success("Link copiado!"); };

  const handleLogout = () => {
    sessionStorage.removeItem("establishment_id");
    sessionStorage.removeItem("establishment_name");
    navigate("/");
  };

  const daysLeft = estData ? Math.max(0, Math.ceil((new Date(estData.paid_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24))) : 0;

  const occupiedCount = tables.filter((t) => t.status !== "livre").length;
  const totalRevenue = tables.reduce((sum, t) => getTableOrderInfo(t.id).total, 0);
  const selectedTableData = tables.find((t) => t.id === selectedTableId);

  // Blocked screen
  if (blocked) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <AlertTriangle className="h-16 w-16 text-primary mx-auto" />
          <h2 className="font-heading font-bold text-2xl text-foreground mt-4">Acesso Suspenso</h2>
          <p className="text-muted-foreground mt-2">
            O período de acesso do seu estabelecimento expirou ou foi desativado pelo administrador.
          </p>
          <p className="text-muted-foreground mt-2">
            Entre em contato com o administrador para renovar o acesso (R$ 75,00 / 15 dias).
          </p>
          {estData && (
            <p className="text-xs text-muted-foreground mt-4">ID: {estData.id}</p>
          )}
          <Button variant="outline" className="mt-6" onClick={handleLogout}>Voltar ao Início</Button>
        </div>
      </div>
    );
  }

  if (tablesLoading || !estData) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <UtensilsCrossed className="h-10 w-10 text-primary animate-pulse-dot" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary">
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={handleLogout}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <UtensilsCrossed className="h-5 w-5 text-primary" />
            <div className="hidden sm:block">
              <span className="font-heading font-bold text-foreground text-sm">{estData.name}</span>
              <span className="text-xs text-muted-foreground ml-2 flex items-center gap-1 inline-flex">
                <Clock className="h-3 w-3" /> {daysLeft} dias restantes
              </span>
            </div>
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

      <div className="container mx-auto px-4 pt-4">
        {/* ID + days info on mobile */}
        <div className="sm:hidden mb-3 bg-card rounded-lg p-3 shadow-card">
          <p className="font-heading font-bold text-foreground text-sm">{estData.name}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
            <Clock className="h-3 w-3" /> {daysLeft} dias restantes • ID: {estData.id.slice(0, 8)}...
          </p>
        </div>

        <div className="flex gap-2 mb-4">
          <Button variant={activeTab === "mesas" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("mesas")}>
            <ClipboardList className="h-4 w-4 mr-1" /> Mesas
          </Button>
          <Button variant={activeTab === "cardapio" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("cardapio")}>
            <Settings className="h-4 w-4 mr-1" /> Cardápio
          </Button>
          <Button variant="outline" size="sm" onClick={copyLink} className="ml-auto">
            <LinkIcon className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Link Clientes</span>
          </Button>
        </div>

        {activeTab === "mesas" && (
          <>
            <div className="flex flex-wrap gap-4 text-xs mb-4">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-success" /> Livre</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-warning" /> Ocupada</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-primary" /> Aberta</span>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {tables.map((table) => {
                const cfg = statusConfig[table.status as keyof typeof statusConfig] || statusConfig.livre;
                const info = getTableOrderInfo(table.id);
                return (
                  <button key={table.id} onClick={() => { if (table.status !== "livre") { setSelectedTableId(table.id); setCloseDialogOpen(true); } }}
                    className={`relative rounded-xl border-2 ${cfg.bg} p-4 flex flex-col items-center gap-1 transition-all duration-300 hover:scale-105 hover:shadow-card-hover cursor-pointer`}>
                    <span className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${cfg.dot} animate-pulse-dot`} />
                    <span className="font-heading font-bold text-foreground text-sm">Mesa {table.table_number}</span>
                    <span className="text-[10px] text-muted-foreground">{cfg.label}</span>
                    {info.total > 0 && <span className="text-xs font-bold text-primary mt-1">R$ {info.total.toFixed(2)}</span>}
                  </button>
                );
              })}
            </div>
          </>
        )}

        {activeTab === "cardapio" && (
          <div className="space-y-6">
            <div className="bg-card rounded-xl p-6 shadow-card">
              <h3 className="font-heading font-semibold text-foreground mb-4">Adicionar Item</h3>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Nome</Label>
                  <Input placeholder="Ex: Hambúrguer" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Preço (R$)</Label>
                  <Input type="number" step="0.01" placeholder="25.00" value={newItemPrice} onChange={(e) => setNewItemPrice(e.target.value)} />
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Categoria</Label>
                  <Input placeholder="Geral" value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value)} />
                </div>
                <div className="flex items-end">
                  <Button variant="cta" className="w-full" onClick={handleAddMenuItem}><Plus className="h-4 w-4 mr-1" /> Adicionar</Button>
                </div>
              </div>
            </div>
            <div className="bg-card rounded-xl p-6 shadow-card">
              <h3 className="font-heading font-semibold text-foreground mb-4">Itens do Cardápio</h3>
              {menuItems.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhum item cadastrado.</p>
              ) : (
                <div className="space-y-2">
                  {menuItems.map((item) => (
                    <div key={item.id} className={`flex items-center justify-between rounded-lg border border-border p-3 ${!item.available ? "opacity-50" : ""}`}>
                      <div>
                        <p className="font-medium text-foreground text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">{item.category} • R$ {item.price.toFixed(2)}</p>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="outline" size="sm" onClick={() => handleToggleAvailability(item)}>
                          {item.available ? "Desativar" : "Ativar"}
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-primary" onClick={() => handleDeleteMenuItem(item.id)}>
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
              <CreditCard className="h-5 w-5 text-primary" /> Mesa {selectedTableData?.table_number}
            </DialogTitle>
            <DialogDescription>Itens consumidos nesta mesa.</DialogDescription>
          </DialogHeader>
          {selectedTableId && (() => {
            const info = getTableOrderInfo(selectedTableId);
            return (
              <div className="space-y-2 mt-2">
                {info.items.map((item, i) => (
                  <div key={i} className="flex justify-between text-sm">
                    <span className="text-foreground">{item.quantity}x {item.name}</span>
                    <span className="text-muted-foreground">R$ {item.total.toFixed(2)}</span>
                  </div>
                ))}
                <div className="border-t border-border pt-3 flex justify-between font-bold">
                  <span className="text-foreground">Total</span>
                  <span className="text-primary text-lg">R$ {info.total.toFixed(2)}</span>
                </div>
              </div>
            );
          })()}
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" onClick={() => setCloseDialogOpen(false)}>Voltar</Button>
            <Button variant="cta" onClick={handleCloseTable}>Fechar Conta</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
