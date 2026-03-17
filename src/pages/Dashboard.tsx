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
  UtensilsCrossed, ArrowLeft, CreditCard, ClipboardList, Settings, Plus, Trash2, Link as LinkIcon, AlertTriangle, Clock, Truck, CheckCircle, PackageCheck, RefreshCw, ImagePlus, BarChart3, MessageSquare, Star, Send,
} from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";

type AdminTab = "mesas" | "cardapio" | "vendas" | "depoimento";

const statusConfig: Record<string, { bg: string; dot: string; label: string }> = {
  livre: { bg: "border-success/30 bg-success/5", dot: "bg-success", label: "Livre" },
  ocupada: { bg: "border-warning/30 bg-warning/5", dot: "bg-warning", label: "Ocupada" },
  aberta: { bg: "border-primary/30 bg-primary/5", dot: "bg-primary", label: "Conta Aberta" },
  entregue: { bg: "border-orange-400/30 bg-orange-400/5", dot: "bg-orange-400", label: "Entregue" },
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

    const fetchEst = async () => {
      const { data } = await supabase.from("establishments").select("*").eq("id", id).single();
      if (data) {
        const est = data as Establishment;
        setEstData(est);
        if (!isEstablishmentActive(est)) setBlocked(true);
      }
    };
    fetchEst();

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

  // Auto-refresh tables every 3 seconds
  useEffect(() => {
    if (!estId) return;
    const interval = setInterval(() => {
      refetchTables();
      refetchOrders();
    }, 3000);
    return () => clearInterval(interval);
  }, [estId]);

  const { tables, loading: tablesLoading, refetch: refetchTables } = useRealtimeTables(estId || undefined);
  const { orders, orderItems, refetchOrders } = useRealtimeOrders(estId || undefined);
  const { items: menuItems, refetch: refetchMenu } = useMenuItems(estId || undefined);

  const [activeTab, setActiveTab] = useState<AdminTab>("mesas");
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [newItemName, setNewItemName] = useState("");
  const [newItemPrice, setNewItemPrice] = useState("");
  const [newItemCategory, setNewItemCategory] = useState("Geral");
  const [newItemImage, setNewItemImage] = useState<File | null>(null);
  const [newTableCount, setNewTableCount] = useState("1");
  const [addTableDialogOpen, setAddTableDialogOpen] = useState(false);
  const [testimonialMessage, setTestimonialMessage] = useState("");
  const [testimonialRating, setTestimonialRating] = useState(5);
  const [sendingTestimonial, setSendingTestimonial] = useState(false);

  const handleSendTestimonial = async () => {
    if (!testimonialMessage.trim() || !estData) return;
    setSendingTestimonial(true);
    try {
      await supabase.from("testimonials").insert({
        establishment_id: estId,
        author_name: estData.name,
        message: testimonialMessage.trim(),
        rating: testimonialRating,
      });
      setTestimonialMessage("");
      setTestimonialRating(5);
      toast.success("Depoimento enviado! Obrigado!");
    } catch {
      toast.error("Erro ao enviar depoimento.");
    } finally {
      setSendingTestimonial(false);
    }
  };


  const [dailySales, setDailySales] = useState<{ orderId: string; items: { name: string; qty: number; total: number }[]; total: number; time: string }[]>([]);
  const [salesLoading, setSalesLoading] = useState(false);

  const fetchDailySales = async () => {
    if (!estId) return;
    setSalesLoading(true);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const { data: closedOrders } = await supabase
      .from("orders")
      .select("*")
      .eq("establishment_id", estId)
      .eq("status", "fechado")
      .gte("created_at", today.toISOString())
      .order("created_at", { ascending: false });

    if (!closedOrders || closedOrders.length === 0) {
      setDailySales([]);
      setSalesLoading(false);
      return;
    }

    const orderIds = closedOrders.map((o) => o.id);
    const { data: allItems } = await supabase
      .from("order_items")
      .select("*")
      .in("order_id", orderIds);

    const sales = closedOrders.map((order) => {
      const oItems = (allItems || []).filter((i) => i.order_id === order.id);
      const items = oItems.map((oi) => {
        const mi = menuItems.find((m) => m.id === oi.menu_item_id);
        return { name: mi?.name || "Item", qty: oi.quantity, total: oi.unit_price * oi.quantity };
      });
      return {
        orderId: order.id,
        items,
        total: items.reduce((s, i) => s + i.total, 0),
        time: new Date(order.created_at).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }),
      };
    });

    setDailySales(sales);
    setSalesLoading(false);
  };

  useEffect(() => {
    if (activeTab === "vendas") fetchDailySales();
  }, [activeTab, estId]);

  const getTableOrderInfo = (tableId: string) => {
    const tableOrders = orders.filter((o) => o.table_id === tableId);
    const items = orderItems.filter((oi) => tableOrders.some((o) => o.id === oi.order_id));
    const total = items.reduce((sum, oi) => sum + oi.unit_price * oi.quantity, 0);
    const itemDetails = items.map((oi) => {
      const menuItem = menuItems.find((m) => m.id === oi.menu_item_id);
      return { name: menuItem?.name || "Item", quantity: oi.quantity, unitPrice: oi.unit_price, total: oi.unit_price * oi.quantity };
    });
    return { total, items: itemDetails, orders: tableOrders };
  };

  const getTableActiveOrders = (tableId: string) => {
    return orders.filter((o) => o.table_id === tableId && o.status !== "fechado");
  };

  const handleUpdateOrderStatus = async (orderId: string, newStatus: string) => {
    await supabase.from("orders").update({ status: newStatus }).eq("id", orderId);
    
    if (newStatus === "entregue" && selectedTableId) {
      await supabase.from("restaurant_tables").update({ status: "entregue" }).eq("id", selectedTableId);
    }
    
    refetchOrders();
    refetchTables();
    toast.success(
      newStatus === "preparando" ? "Pedido em preparo!" :
      newStatus === "a_caminho" ? "Pedido a caminho!" :
      newStatus === "entregue" ? "Pedido entregue!" : "Status atualizado!"
    );
  };

  const handleFinalizeTable = async () => {
    if (!selectedTableId) return;
    const tableOrders = orders.filter((o) => o.table_id === selectedTableId);
    for (const order of tableOrders) {
      await supabase.from("orders").update({ status: "fechado" }).eq("id", order.id);
    }
    await supabase.from("restaurant_tables").update({ status: "livre" }).eq("id", selectedTableId);
    setTableDialogOpen(false);
    setSelectedTableId(null);
    toast.success("Mesa finalizada e liberada!");
  };

  const handleAddTables = async () => {
    if (!estId) return;
    const count = parseInt(newTableCount);
    if (!count || count < 1) { toast.error("Número inválido."); return; }
    
    const maxNumber = tables.length > 0 ? Math.max(...tables.map(t => t.table_number)) : 0;
    const newTables = Array.from({ length: count }, (_, i) => ({
      table_number: maxNumber + i + 1,
      status: "livre",
      establishment_id: estId,
    }));
    
    await supabase.from("restaurant_tables").insert(newTables);
    refetchTables();
    setAddTableDialogOpen(false);
    setNewTableCount("1");
    toast.success(`${count} mesa(s) adicionada(s)!`);
  };

  const handleDeleteTable = async (tableId: string) => {
    await supabase.from("restaurant_tables").delete().eq("id", tableId);
    refetchTables();
    toast.success("Mesa removida!");
  };

  const handleAddMenuItem = async () => {
    if (!newItemName.trim() || !newItemPrice || !estId) return;
    const price = parseFloat(newItemPrice);
    if (isNaN(price) || price <= 0) { toast.error("Preço inválido."); return; }

    let image_url: string | null = null;
    if (newItemImage) {
      const ext = newItemImage.name.split('.').pop();
      const path = `${estId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("menu-images").upload(path, newItemImage);
      if (error) { toast.error("Erro ao enviar imagem."); return; }
      const { data: urlData } = supabase.storage.from("menu-images").getPublicUrl(path);
      image_url = urlData.publicUrl;
    }

    await supabase.from("menu_items").insert({
      name: newItemName.trim(), price, category: newItemCategory.trim() || "Geral", available: true, establishment_id: estId, image_url,
    });
    setNewItemName(""); setNewItemPrice(""); setNewItemCategory("Geral"); setNewItemImage(null);
    refetchMenu();
    toast.success("Item adicionado!");
  };

  const handleUploadImage = async (item: MenuItem, file: File) => {
    const ext = file.name.split('.').pop();
    const path = `${estId}/${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("menu-images").upload(path, file);
    if (error) { toast.error("Erro ao enviar imagem."); return; }
    const { data: urlData } = supabase.storage.from("menu-images").getPublicUrl(path);
    await supabase.from("menu_items").update({ image_url: urlData.publicUrl }).eq("id", item.id);
    refetchMenu();
    toast.success("Imagem atualizada!");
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

  // Live countdown for days remaining - recalculates every 3 seconds
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 3000);
    return () => clearInterval(interval);
  }, []);

  // Also re-fetch establishment data every 30s for paid_until sync
  useEffect(() => {
    if (!estId) return;
    const interval = setInterval(async () => {
      const { data } = await supabase.from("establishments").select("*").eq("id", estId).single();
      if (data) {
        const est = data as Establishment;
        setEstData(est);
        setBlocked(!isEstablishmentActive(est));
      }
    }, 30000);
    return () => clearInterval(interval);
  }, [estId]);

  const daysLeft = estData ? Math.max(0, Math.ceil((new Date(estData.paid_until).getTime() - now) / (1000 * 60 * 60 * 24))) : 0;
  const occupiedCount = tables.filter((t) => t.status !== "livre").length;
  const totalRevenue = tables.reduce((sum, t) => sum + getTableOrderInfo(t.id).total, 0);
  const selectedTableData = tables.find((t) => t.id === selectedTableId);

  if (blocked) {
    const whatsappUrl = `https://wa.me/557799927624?text=${encodeURIComponent(`Olá! Gostaria de renovar o acesso do meu estabelecimento "${estData?.name || ""}" (ID: ${estData?.id || ""}). Plano R$ 75,00 / 15 dias.`)}`;
    return (
      <div className="min-h-screen bg-background flex items-center justify-center px-4">
        <div className="text-center max-w-md">
          <AlertTriangle className="h-16 w-16 text-primary mx-auto" />
          <h2 className="font-heading font-bold text-2xl text-foreground mt-4">Acesso Suspenso</h2>
          <p className="text-muted-foreground mt-2">
            O período de acesso do seu estabelecimento expirou ou foi desativado pelo administrador.
          </p>
          <p className="text-muted-foreground mt-2">
            Para renovar, entre em contato pelo WhatsApp (R$ 75,00 / 15 dias).
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-6 bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-3 px-6 rounded-xl transition-colors text-base"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.75.75 0 00.917.918l4.462-1.494A11.943 11.943 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.237 0-4.308-.744-5.975-1.999l-.417-.312-2.648.886.886-2.648-.312-.417A9.935 9.935 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/></svg>
            Chamar no WhatsApp
          </a>
          <div className="mt-4">
            <Button variant="outline" onClick={handleLogout}>Voltar ao Início</Button>
          </div>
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
                <RefreshCw className="h-3 w-3 text-primary animate-spin" style={{ animationDuration: '3s' }} />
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
        {daysLeft <= 5 && (
          <div className="mb-4 rounded-xl border-2 border-destructive/50 bg-destructive/10 p-4 flex items-center gap-3">
            <AlertTriangle className="h-6 w-6 text-destructive flex-shrink-0" />
            <div className="flex-1">
              <p className="font-heading font-bold text-destructive text-sm">
                {daysLeft === 0 ? "Seu plano expira hoje!" : `Seu plano expira em ${daysLeft} dia${daysLeft > 1 ? "s" : ""}!`}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">Entre em contato para renovar e não perder o acesso.</p>
            </div>
            <a
              href={`https://wa.me/557799927624?text=${encodeURIComponent(`Olá! Gostaria de renovar o acesso do meu estabelecimento "${estData.name}". Plano R$ 75,00 / 15 dias.`)}`}
              target="_blank"
              rel="noopener noreferrer"
              className="bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-2 px-4 rounded-lg text-xs transition-colors flex-shrink-0"
            >
              Renovar
            </a>
          </div>
        )}
        <div className="sm:hidden mb-3 bg-card rounded-lg p-3 shadow-card">
          <p className="font-heading font-bold text-foreground text-sm">{estData.name}</p>
          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-1">
            <Clock className="h-3 w-3" /> {daysLeft} dias restantes
            <RefreshCw className="h-3 w-3 text-primary animate-spin" style={{ animationDuration: '3s' }} />
          </p>
        </div>

        <div className="flex flex-wrap gap-2 mb-4">
          <Button variant={activeTab === "mesas" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("mesas")}>
            <ClipboardList className="h-4 w-4 mr-1" /> Mesas
          </Button>
          <Button variant={activeTab === "cardapio" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("cardapio")}>
            <Settings className="h-4 w-4 mr-1" /> Cardápio
          </Button>
          <Button variant={activeTab === "vendas" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("vendas")}>
            <BarChart3 className="h-4 w-4 mr-1" /> Vendas
          </Button>
          <Button variant={activeTab === "depoimento" ? "default" : "outline"} size="sm" onClick={() => setActiveTab("depoimento")}>
            <MessageSquare className="h-4 w-4 mr-1" /> <span className="hidden sm:inline">Depoimento</span>
          </Button>
          <Button variant="outline" size="sm" onClick={copyLink}>
            <LinkIcon className="h-4 w-4 mr-1" /> Link
          </Button>
        </div>

        {activeTab === "mesas" && (
          <>
            <div className="flex flex-wrap items-center gap-4 text-xs mb-4">
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-success" /> Livre</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-warning" /> Ocupada</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-primary" /> Conta Aberta</span>
              <span className="flex items-center gap-1.5"><span className="w-3 h-3 rounded-full bg-orange-400" /> Entregue</span>
              <div className="flex items-center gap-2 ml-auto">
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => { refetchTables(); refetchOrders(); toast.success("Atualizado!"); }}>
                  <RefreshCw className="h-4 w-4 text-primary animate-spin" style={{ animationDuration: '3s' }} />
                </Button>
                <Button variant="outline" size="sm" onClick={() => setAddTableDialogOpen(true)}>
                  <Plus className="h-4 w-4 mr-1" /> Adicionar Mesas
                </Button>
                <Button variant="outline" size="sm" className="text-primary" onClick={() => {
                  const freeTables = tables.filter(t => t.status === "livre");
                  if (freeTables.length === 0) { toast.error("Nenhuma mesa livre para remover."); return; }
                  const lastFree = freeTables[freeTables.length - 1];
                  handleDeleteTable(lastFree.id);
                }}>
                  <Trash2 className="h-4 w-4 mr-1" /> Remover Mesa
                </Button>
              </div>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-3">
              {tables.map((table) => {
                const cfg = statusConfig[table.status as keyof typeof statusConfig] || statusConfig.livre;
                const info = getTableOrderInfo(table.id);
                return (
                  <button key={table.id} onClick={() => { setSelectedTableId(table.id); setTableDialogOpen(true); }}
                    className={`relative rounded-xl border-2 ${cfg.bg} p-4 flex flex-col items-center gap-1 transition-all duration-300 hover:scale-105 hover:shadow-card-hover cursor-pointer`}>
                    <span className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${cfg.dot} animate-pulse-dot`} />
                    <span className="font-heading font-bold text-foreground text-sm">Mesa {table.table_number}</span>
                    <span className="text-[10px] text-muted-foreground">{cfg.label}</span>
                    {info.total > 0 && <span className="text-xs font-bold text-primary mt-1">R$ {info.total.toFixed(2)}</span>}
                    {(() => {
                      const activeOrder = info.orders.find((o: any) => o.payment_method && o.status === "aberta");
                      if (!activeOrder) return null;
                      const pm = (activeOrder as any).payment_method;
                      return (
                        <span className="text-[10px] font-semibold text-primary mt-0.5">
                          {pm === "cartao" ? "💳 Cartão" : pm === "pix" ? "📱 Pix" : "💵 Dinheiro"}
                        </span>
                      );
                    })()}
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
              <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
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
                <div>
                  <Label className="text-xs text-muted-foreground">Imagem</Label>
                  <label className="flex items-center gap-2 cursor-pointer border border-border rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
                    <ImagePlus className="h-4 w-4 text-primary" />
                    {newItemImage ? newItemImage.name.slice(0, 15) + "..." : "Escolher foto"}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => setNewItemImage(e.target.files?.[0] || null)} />
                  </label>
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
                      <div className="flex items-center gap-3">
                        {item.image_url ? (
                          <img src={item.image_url} alt={item.name} className="w-12 h-12 rounded-lg object-cover" />
                        ) : (
                          <div className="w-12 h-12 rounded-lg bg-muted flex items-center justify-center">
                            <ImagePlus className="h-5 w-5 text-muted-foreground" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium text-foreground text-sm">{item.name}</p>
                          <p className="text-xs text-muted-foreground">{item.category} • R$ {item.price.toFixed(2)}</p>
                        </div>
                      </div>
                      <div className="flex gap-2 items-center">
                        <label className="cursor-pointer">
                          <ImagePlus className="h-4 w-4 text-primary hover:text-primary/80 transition-colors" />
                          <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleUploadImage(item, e.target.files[0]); }} />
                        </label>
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

        {activeTab === "vendas" && (
          <div className="space-y-4">
            <div className="bg-card rounded-xl p-6 shadow-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="font-heading font-semibold text-foreground flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-primary" /> Resumo de Vendas — Hoje
                </h3>
                <Button variant="ghost" size="icon" className="h-8 w-8" onClick={fetchDailySales}>
                  <RefreshCw className="h-4 w-4 text-primary" />
                </Button>
              </div>

              {salesLoading ? (
                <p className="text-muted-foreground text-sm animate-pulse">Carregando...</p>
              ) : dailySales.length === 0 ? (
                <p className="text-muted-foreground text-sm">Nenhuma venda finalizada hoje.</p>
              ) : (
                <>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mb-6">
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <p className="text-2xl font-heading font-bold text-primary">{dailySales.length}</p>
                      <p className="text-xs text-muted-foreground">Pedidos</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <p className="text-2xl font-heading font-bold text-success">
                        R$ {dailySales.reduce((s, o) => s + o.total, 0).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">Total do Dia</p>
                    </div>
                    <div className="bg-muted rounded-lg p-4 text-center">
                      <p className="text-2xl font-heading font-bold text-foreground">
                        R$ {(dailySales.reduce((s, o) => s + o.total, 0) / dailySales.length).toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground">Ticket Médio</p>
                    </div>
                  </div>

                  <h4 className="font-heading font-semibold text-foreground text-sm mb-3">Pedidos Finalizados</h4>
                  <div className="space-y-2 max-h-[50vh] overflow-y-auto">
                    {dailySales.map((sale) => (
                      <div key={sale.orderId} className="border border-border rounded-lg p-3">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs text-muted-foreground">{sale.time}</span>
                          <span className="font-semibold text-primary text-sm">R$ {sale.total.toFixed(2)}</span>
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {sale.items.map((i, idx) => (
                            <span key={idx}>
                              {i.qty}x {i.name}{idx < sale.items.length - 1 ? " • " : ""}
                            </span>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        )}

        {activeTab === "depoimento" && (
          <div className="space-y-4">
            <div className="bg-card rounded-xl p-6 shadow-card">
              <h3 className="font-heading font-semibold text-foreground flex items-center gap-2 mb-4">
                <MessageSquare className="h-5 w-5 text-primary" /> Deixe seu depoimento sobre o site
              </h3>
              <p className="text-sm text-muted-foreground mb-4">
                Seu comentário aparecerá na página inicial para outros estabelecimentos verem!
              </p>
              <div className="space-y-3">
                <div>
                  <Label className="text-xs text-muted-foreground">Avaliação</Label>
                  <div className="flex gap-1 mt-1">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <button key={n} onClick={() => setTestimonialRating(n)} className="p-0.5">
                        <Star className={`h-6 w-6 ${n <= testimonialRating ? "fill-warning text-warning" : "text-muted"}`} />
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Sua mensagem</Label>
                  <Textarea
                    placeholder="Conte como o ComandaFácil ajudou seu restaurante..."
                    value={testimonialMessage}
                    onChange={(e) => setTestimonialMessage(e.target.value)}
                    className="mt-1 resize-none"
                    rows={4}
                  />
                </div>
                <Button variant="cta" className="w-full" onClick={handleSendTestimonial} disabled={sendingTestimonial || !testimonialMessage.trim()}>
                  <Send className="h-4 w-4 mr-1" />
                  {sendingTestimonial ? "Enviando..." : "Enviar Depoimento"}
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Table Detail / Order Control Dialog */}
      <Dialog open={tableDialogOpen} onOpenChange={setTableDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <CreditCard className="h-5 w-5 text-primary" /> Mesa {selectedTableData?.table_number}
            </DialogTitle>
            <DialogDescription>
              {selectedTableData?.status === "livre" ? "Mesa livre — sem pedidos ativos." : "Gerencie os pedidos desta mesa."}
            </DialogDescription>
          </DialogHeader>

          {selectedTableId && (() => {
            const info = getTableOrderInfo(selectedTableId);
            const activeOrders = getTableActiveOrders(selectedTableId);
            const tableStatus = selectedTableData?.status;

            if (tableStatus === "livre") {
              return (
                <div className="space-y-4 mt-2">
                  <p className="text-sm text-muted-foreground text-center py-4">Nenhum pedido ativo nesta mesa.</p>
                  <Button variant="outline" className="w-full text-primary" size="sm" onClick={() => { handleDeleteTable(selectedTableId); setTableDialogOpen(false); }}>
                    <Trash2 className="h-4 w-4 mr-1" /> Remover Mesa
                  </Button>
                </div>
              );
            }

            return (
              <div className="space-y-4 mt-2">
                {/* Order items */}
                <div className="space-y-2">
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

                {/* Order status controls */}
                <div className="space-y-2">
                  <h4 className="text-sm font-semibold text-foreground">Controle de Pedidos</h4>
                  {activeOrders.map((order) => (
                    <div key={order.id} className="rounded-lg border border-border p-3 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">Pedido #{order.id.slice(0, 6)}</span>
                        <div className="flex items-center gap-2">
                          {(order as any).payment_method && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                              {(order as any).payment_method === "cartao" ? "💳 Cartão" : (order as any).payment_method === "pix" ? "📱 Pix" : "💵 Dinheiro"}
                            </span>
                          )}
                          <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                            order.status === "preparando" ? "bg-warning/10 text-warning" :
                            order.status === "a_caminho" ? "bg-success/10 text-success" :
                            order.status === "entregue" ? "bg-orange-400/10 text-orange-400" :
                            order.status === "aberta" ? "bg-primary/10 text-primary" :
                            "bg-muted text-muted-foreground"
                          }`}>
                            {order.status === "preparando" ? "Preparando" :
                             order.status === "a_caminho" ? "A Caminho" :
                             order.status === "entregue" ? "Entregue" :
                             order.status === "aberta" ? "Conta Aberta" :
                             order.status}
                          </span>
                        </div>
                      </div>
                      {(order as any).notes && (
                        <p className="text-xs text-muted-foreground bg-muted rounded-md px-2 py-1 mt-1">
                          📝 {(order as any).notes}
                        </p>
                      )}
                      <div className="flex gap-2 flex-wrap">
                        {order.status === "preparando" && (
                          <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, "a_caminho")}>
                            <Truck className="h-3 w-3 mr-1" /> A Caminho
                          </Button>
                        )}
                        {order.status === "a_caminho" && (
                          <Button size="sm" variant="outline" onClick={() => handleUpdateOrderStatus(order.id, "entregue")}>
                            <PackageCheck className="h-3 w-3 mr-1" /> Entregue
                          </Button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* Finalize table */}
                <DialogFooter className="gap-2">
                  <Button variant="outline" onClick={() => setTableDialogOpen(false)}>Voltar</Button>
                  <Button variant="cta" onClick={handleFinalizeTable}>
                    <CheckCircle className="h-4 w-4 mr-1" /> Finalizar Mesa
                  </Button>
                </DialogFooter>
              </div>
            );
          })()}
        </DialogContent>
      </Dialog>

      {/* Add Tables Dialog */}
      <Dialog open={addTableDialogOpen} onOpenChange={setAddTableDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Adicionar Mesas</DialogTitle>
            <DialogDescription>Quantas mesas deseja adicionar?</DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <Label className="text-foreground font-medium">Quantidade</Label>
            <Input type="number" min={1} value={newTableCount} onChange={(e) => setNewTableCount(e.target.value)} className="mt-2" />
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setAddTableDialogOpen(false)}>Cancelar</Button>
            <Button variant="cta" onClick={handleAddTables}>Adicionar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
