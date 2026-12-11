import { useState, useEffect } from "react";
import { differenceInCalendarDays } from "date-fns";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useRealtimeTables, useRealtimeOrders, useMenuItems, type MenuItem, isEstablishmentActive, type Establishment } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  UtensilsCrossed, ArrowLeft, CreditCard, ClipboardList, Settings, Plus, Trash2, Link as LinkIcon,
  AlertTriangle, Clock, Truck, CheckCircle, PackageCheck, RefreshCw, ImagePlus, BarChart3,
  MessageSquare, Star, Send, QrCode, ChevronDown, TrendingUp, DollarSign, ShoppingBag,
  Eye, EyeOff, Pencil, X,
} from "lucide-react";
import { toast } from "sonner";
import { Textarea } from "@/components/ui/textarea";
import { motion, AnimatePresence } from "framer-motion";

type AdminTab = "mesas" | "cardapio" | "vendas" | "depoimento";

type ImportedMenuItem = { name: string; price: string; category: string };


const statusConfig: Record<string, { bg: string; dot: string; label: string; border: string }> = {
  livre: { bg: "bg-emerald-50 dark:bg-emerald-950/20", dot: "bg-emerald-500", label: "Livre", border: "border-emerald-200 dark:border-emerald-800" },
  ocupada: { bg: "bg-amber-50 dark:bg-amber-950/20", dot: "bg-amber-500", label: "Ocupada", border: "border-amber-200 dark:border-amber-800" },
  aberta: { bg: "bg-blue-50 dark:bg-blue-950/20", dot: "bg-blue-500", label: "Conta Aberta", border: "border-blue-200 dark:border-blue-800" },
  entregue: { bg: "bg-orange-50 dark:bg-orange-950/20", dot: "bg-orange-400", label: "Entregue", border: "border-orange-200 dark:border-orange-800" },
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

  useEffect(() => {
    if (!estId) return;
    const interval = setInterval(() => {
      refetchTables();
      refetchOrders();
    }, 5000);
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
  const [newItemDescription, setNewItemDescription] = useState("");
  const [newTableCount, setNewTableCount] = useState("1");
  const [addTableDialogOpen, setAddTableDialogOpen] = useState(false);
  const [testimonialMessage, setTestimonialMessage] = useState("");
  const [testimonialRating, setTestimonialRating] = useState(5);
  const [sendingTestimonial, setSendingTestimonial] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showAddItem, setShowAddItem] = useState(false);
  const [importingMenuPhoto, setImportingMenuPhoto] = useState(false);
  const [importedMenuItems, setImportedMenuItems] = useState<ImportedMenuItem[]>([]);
  const [importReviewOpen, setImportReviewOpen] = useState(false);
  const [savingImportedItems, setSavingImportedItems] = useState(false);

  const [editingItem, setEditingItem] = useState<MenuItem | null>(null);
  const [editName, setEditName] = useState("");
  const [editPrice, setEditPrice] = useState("");
  const [editCategory, setEditCategory] = useState("");
  const [editImage, setEditImage] = useState<File | null>(null);
  const [editSaving, setEditSaving] = useState(false);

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
      toast.success("Depoimento enviado! Obrigado pelo feedback!");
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
      newStatus === "preparando" ? "🍳 Pedido em preparo!" :
      newStatus === "a_caminho" ? "🚀 Pedido a caminho!" :
      newStatus === "entregue" ? "✅ Pedido entregue!" : "Status atualizado!"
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
    toast.success("🎉 Mesa finalizada e liberada!");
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
    if (!newItemName.trim() || !newItemPrice || !estId) {
      toast.error("Preencha nome e preço.");
      return;
    }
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
    setNewItemName(""); setNewItemPrice(""); setNewItemCategory("Geral"); setNewItemImage(null); setNewItemDescription("");
    setShowAddItem(false);
    refetchMenu();
    toast.success("✅ Item adicionado ao cardápio!");
  };

  const handleImportMenuPhoto = async (file: File) => {
    if (!file.type.startsWith("image/")) {
      toast.error("Escolha uma imagem do cardápio.");
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error("A imagem deve ter no máximo 12 MB.");
      return;
    }

    setImportingMenuPhoto(true);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result || "");
          const encoded = result.split(",")[1];
          if (encoded) resolve(encoded);
          else reject(new Error("Não foi possível ler a imagem."));
        };
        reader.onerror = () => reject(new Error("Falha ao ler a imagem."));
        reader.readAsDataURL(file);
      });

      const response = await fetch("/.netlify/functions/extract-menu-photo", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mimeType: file.type, imageBase64: base64 }),
      });
      const data = await response.json().catch(() => null);
      if (!response.ok) throw new Error(data?.error || "Falha ao analisar a foto.");
      const extracted = Array.isArray(data?.items) ? data.items : [];
      const normalized = extracted
        .filter((item: any) => item && typeof item.name === "string")
        .map((item: any) => ({
          name: String(item.name).trim(),
          price: item.price === null || item.price === undefined ? "" : String(item.price).replace(",", "."),
          category: String(item.category || "Geral").trim() || "Geral",
        }))
        .filter((item: ImportedMenuItem) => item.name);
      if (!normalized.length) {
        toast.error("Não encontrei itens legíveis nessa foto. Tente uma imagem mais nítida.");
        return;
      }
      setImportedMenuItems(normalized);
      setImportReviewOpen(true);
      toast.success(`${normalized.length} item(ns) extraído(s). Confira antes de salvar.`);
    } catch (error: any) {
      console.error("Erro ao importar cardápio:", error);
      const message = error?.context?.body?.error || error?.message;
      toast.error(message || "Não foi possível ler o cardápio. Verifique se GEMINI_API_KEY está configurada no Netlify.");
    } finally {
      setImportingMenuPhoto(false);
    }
  };

  const handleSaveImportedItems = async () => {
    if (!estId) return;
    const validItems = importedMenuItems
      .map((item) => ({ ...item, parsedPrice: Number(item.price.replace(",", ".")) }))
      .filter((item) => item.name.trim() && Number.isFinite(item.parsedPrice) && item.parsedPrice > 0);
    if (!validItems.length) {
      toast.error("Adicione pelo menos um item com nome e preço válido.");
      return;
    }
    setSavingImportedItems(true);
    const { error } = await supabase.from("menu_items").insert(
      validItems.map((item) => ({
        name: item.name.trim(),
        price: item.parsedPrice,
        category: item.category.trim() || "Geral",
        available: true,
        establishment_id: estId,
        image_url: null,
      }))
    );
    setSavingImportedItems(false);
    if (error) {
      toast.error("Erro ao salvar os itens importados.");
      return;
    }
    setImportReviewOpen(false);
    setImportedMenuItems([]);
    refetchMenu();
    toast.success(`${validItems.length} item(ns) adicionados ao cardápio!`);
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
    // Remove order_items referencing this menu item first
    await supabase.from("order_items").delete().eq("menu_item_id", id);
    const { error } = await supabase.from("menu_items").delete().eq("id", id);
    if (error) {
      toast.error("Erro ao remover item.");
      return;
    }
    refetchMenu();
    toast.success("Item removido.");
  };

  const openEditItem = (item: MenuItem) => {
    setEditingItem(item);
    setEditName(item.name);
    setEditPrice(item.price.toString());
    setEditCategory(item.category);
    setEditImage(null);
  };

  const handleEditMenuItem = async () => {
    if (!editingItem || !editName.trim() || !editPrice) return;
    const price = parseFloat(editPrice);
    if (isNaN(price) || price <= 0) { toast.error("Preço inválido."); return; }
    setEditSaving(true);

    let image_url = editingItem.image_url;
    if (editImage) {
      const ext = editImage.name.split('.').pop();
      const path = `${estId}/${Date.now()}.${ext}`;
      const { error } = await supabase.storage.from("menu-images").upload(path, editImage);
      if (error) { toast.error("Erro ao enviar imagem."); setEditSaving(false); return; }
      const { data: urlData } = supabase.storage.from("menu-images").getPublicUrl(path);
      image_url = urlData.publicUrl;
    }

    await supabase.from("menu_items").update({
      name: editName.trim(), price, category: editCategory.trim() || "Geral", image_url,
    }).eq("id", editingItem.id);

    setEditingItem(null);
    setEditSaving(false);
    refetchMenu();
    toast.success("✅ Item atualizado!");
  };

  const handleToggleAvailability = async (item: MenuItem) => {
    await supabase.from("menu_items").update({ available: !item.available }).eq("id", item.id);
    refetchMenu();
    toast.success(item.available ? "Item desativado." : "Item ativado!");
  };

  const customerLink = `${window.location.origin}/cliente?est=${estId}`;
  const copyLink = () => {
    navigator.clipboard.writeText(customerLink);
    setLinkCopied(true);
    toast.success("Link copiado!");
    setTimeout(() => setLinkCopied(false), 2000);
  };

  const handleLogout = () => {
    sessionStorage.removeItem("establishment_id");
    sessionStorage.removeItem("establishment_name");
    navigate("/");
  };

  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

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

  const daysLeft = estData
    ? Math.max(0, differenceInCalendarDays(new Date(estData.paid_until), new Date(now)))
    : 0;

  const getCountdown = () => {
    if (!estData) return "";
    const diff = new Date(estData.paid_until).getTime() - now;
    if (diff <= 0) return "0d 00h 00m 00s";
    const d = Math.floor(diff / (1000 * 60 * 60 * 24));
    const h = Math.floor((diff / (1000 * 60 * 60)) % 24);
    const m = Math.floor((diff / (1000 * 60)) % 60);
    const s = Math.floor((diff / 1000) % 60);
    return `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  };
  const countdown = getCountdown();
  const occupiedCount = tables.filter((t) => t.status !== "livre").length;
  const totalRevenue = tables.reduce((sum, t) => sum + getTableOrderInfo(t.id).total, 0);
  const selectedTableData = tables.find((t) => t.id === selectedTableId);

  const categories = [...new Set(menuItems.map((m) => m.category))];

  if (blocked) {
    const whatsappUrl = `https://wa.me/5577920049252?text=${encodeURIComponent(`Olá! Gostaria de renovar o acesso do meu estabelecimento "${estData?.name || ""}" (ID: ${estData?.id || ""}). Plano R$ 75,00 / 15 dias.`)}`;
    return (
      <div className="min-h-screen bg-gradient-to-br from-background to-secondary flex items-center justify-center px-4">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="text-center max-w-md bg-card rounded-2xl p-8 shadow-lg border border-border"
        >
          <div className="w-20 h-20 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="h-10 w-10 text-destructive" />
          </div>
          <h2 className="font-heading font-bold text-2xl text-foreground mt-2">Acesso Suspenso</h2>
          <p className="text-muted-foreground mt-3 leading-relaxed">
            O período de acesso do seu estabelecimento expirou ou foi desativado.
          </p>
          <p className="text-muted-foreground mt-1 text-sm">
            Para renovar: <span className="font-semibold text-foreground">R$ 75,00 / 15 dias</span>
          </p>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 mt-6 bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-3 px-6 rounded-xl transition-colors text-base shadow-md"
          >
            <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.75.75 0 00.917.918l4.462-1.494A11.943 11.943 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.237 0-4.308-.744-5.975-1.999l-.417-.312-2.648.886.886-2.648-.312-.417A9.935 9.935 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/></svg>
            Renovar pelo WhatsApp
          </a>
          <div className="mt-4">
            <Button variant="outline" onClick={handleLogout} className="w-full">Voltar ao Início</Button>
          </div>
        </motion.div>
      </div>
    );
  }

  if (tablesLoading || !estData) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <UtensilsCrossed className="h-10 w-10 text-primary animate-pulse" />
          <p className="text-sm text-muted-foreground">Carregando painel...</p>
        </div>
      </div>
    );
  }

  const tabs: { id: AdminTab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: "mesas", label: "Mesas", icon: ClipboardList, count: occupiedCount > 0 ? occupiedCount : undefined },
    { id: "cardapio", label: "Cardápio", icon: Settings, count: menuItems.length > 0 ? menuItems.length : undefined },
    { id: "vendas", label: "Vendas", icon: BarChart3 },
    { id: "depoimento", label: "Depoimento", icon: MessageSquare },
  ];

  return (
    <div className="min-h-screen bg-secondary">
      {/* Header */}
      <header className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={handleLogout} className="hover:bg-muted">
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <UtensilsCrossed className="h-4 w-4 text-primary" />
              </div>
              <div className="hidden sm:block">
                <p className="font-heading font-bold text-foreground text-sm leading-tight">{estData.name}</p>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  <span className="font-mono text-[10px] tabular-nums">{countdown}</span>
                </p>
              </div>
            </div>
          </div>

          {/* Stats bar */}
          <div className="flex items-center gap-3 text-sm">
            <div className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-muted rounded-lg">
              <div className="w-2 h-2 rounded-full bg-amber-500" />
              <span className="text-foreground font-semibold">{occupiedCount}</span>
              <span className="text-muted-foreground text-xs">ocupadas</span>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-primary/10 rounded-lg">
              <DollarSign className="h-3.5 w-3.5 text-primary" />
              <span className="font-bold text-primary">R$ {totalRevenue.toFixed(2)}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={copyLink}
              className={`hidden sm:flex gap-1.5 transition-all ${linkCopied ? "border-emerald-500 text-emerald-600" : ""}`}
            >
              {linkCopied ? <CheckCircle className="h-3.5 w-3.5" /> : <LinkIcon className="h-3.5 w-3.5" />}
              <span className="text-xs">{linkCopied ? "Copiado!" : "Link Cliente"}</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 pt-4 pb-10">
        {/* Expiry warning */}
        <AnimatePresence>
          {daysLeft <= 5 && (
            <motion.div
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 rounded-xl border-2 border-destructive/40 bg-destructive/10 p-4 flex items-center gap-3"
            >
              <AlertTriangle className="h-5 w-5 text-destructive flex-shrink-0" />
              <div className="flex-1">
                <p className="font-semibold text-destructive text-sm">
                  {daysLeft === 0 ? "Seu plano expira hoje!" : `Plano expira em ${daysLeft} dia${daysLeft > 1 ? "s" : ""}!`}
                </p>
                <p className="text-xs text-muted-foreground">Renove para não perder o acesso.</p>
              </div>
              <a
                href={`https://wa.me/5577920049252?text=${encodeURIComponent(`Olá! Gostaria de renovar o acesso do "${estData.name}". Plano R$ 75,00 / 15 dias.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-2 px-4 rounded-lg text-xs transition-colors flex-shrink-0"
              >
                Renovar
              </a>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Mobile header info */}
        <div className="sm:hidden mb-3 bg-card rounded-xl p-3 shadow-sm border border-border flex items-center justify-between">
          <div>
            <p className="font-heading font-bold text-foreground text-sm">{estData.name}</p>
            <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
              <Clock className="h-3 w-3" /> <span className="font-mono tabular-nums">{countdown}</span>
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={copyLink} className="gap-1">
            <LinkIcon className="h-3.5 w-3.5" />
            <span className="text-xs">Link</span>
          </Button>
        </div>

        {/* Tabs */}
        <div className="flex gap-1.5 mb-5 bg-card p-1.5 rounded-xl border border-border shadow-sm overflow-x-auto">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap flex-1 justify-center ${
                  isActive
                    ? "bg-primary text-primary-foreground shadow-sm"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${isActive ? "bg-white/20" : "bg-primary/10 text-primary"}`}>
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        <AnimatePresence mode="wait">
          {/* === MESAS === */}
          {activeTab === "mesas" && (
            <motion.div
              key="mesas"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              {/* Legend + controls */}
              <div className="flex flex-wrap items-center gap-3 text-xs mb-4">
                {Object.entries(statusConfig).map(([key, cfg]) => (
                  <span key={key} className="flex items-center gap-1.5 text-muted-foreground">
                    <span className={`w-2.5 h-2.5 rounded-full ${cfg.dot}`} />
                    {cfg.label}
                  </span>
                ))}
                <div className="flex items-center gap-2 ml-auto">
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => { refetchTables(); refetchOrders(); toast.success("Atualizado!"); }}
                  >
                    <RefreshCw className="h-4 w-4 text-primary" />
                  </Button>
                  <Button variant="outline" size="sm" onClick={() => setAddTableDialogOpen(true)}>
                    <Plus className="h-4 w-4 mr-1" /> Adicionar
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    className="text-destructive hover:text-destructive"
                    onClick={() => {
                      const freeTables = tables.filter(t => t.status === "livre");
                      if (freeTables.length === 0) { toast.error("Nenhuma mesa livre para remover."); return; }
                      handleDeleteTable(freeTables[freeTables.length - 1].id);
                    }}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Remover
                  </Button>
                </div>
              </div>

              {tables.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-xl border border-border">
                  <ClipboardList className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Nenhuma mesa cadastrada</p>
                  <p className="text-sm text-muted-foreground mt-1">Clique em "Adicionar" para criar suas mesas</p>
                </div>
              ) : (
                <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-3">
                  {tables.map((table) => {
                    const cfg = statusConfig[table.status as keyof typeof statusConfig] || statusConfig.livre;
                    const info = getTableOrderInfo(table.id);
                    const activeOrder = info.orders.find((o: any) => o.payment_method && o.status === "aberta");
                    return (
                      <motion.button
                        key={table.id}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.97 }}
                        onClick={() => { setSelectedTableId(table.id); setTableDialogOpen(true); }}
                        className={`relative rounded-xl border-2 ${cfg.border} ${cfg.bg} p-3 flex flex-col items-center gap-0.5 transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md`}
                      >
                        <span className={`absolute top-1.5 right-1.5 w-2 h-2 rounded-full ${cfg.dot} ${table.status !== "livre" ? "animate-pulse" : ""}`} />
                        <span className="font-heading font-bold text-foreground text-base">{table.table_number}</span>
                        <span className="text-[10px] text-muted-foreground">{cfg.label}</span>
                        {info.total > 0 && (
                          <span className="text-[11px] font-bold text-primary mt-0.5">R$ {info.total.toFixed(2)}</span>
                        )}
                        {activeOrder && (
                          <span className="text-[10px] font-semibold text-blue-600 mt-0.5">
                            {(activeOrder as any).payment_method === "cartao" ? "💳" : (activeOrder as any).payment_method === "pix" ? "📱" : "💵"}
                          </span>
                        )}
                      </motion.button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* === CARDÁPIO === */}
          {activeTab === "cardapio" && (
            <motion.div
              key="cardapio"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div className="bg-card rounded-xl p-4 border border-border shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <p className="font-heading font-semibold text-foreground">Importar cardápio por foto</p>
                    <p className="text-xs text-muted-foreground mt-0.5">A IA identifica nomes, preços e categorias para você revisar.</p>
                  </div>
                  <label className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold cursor-pointer border border-primary text-primary hover:bg-primary/5 transition-colors ${importingMenuPhoto ? "opacity-60 pointer-events-none" : ""}`}>
                    {importingMenuPhoto ? <RefreshCw className="h-4 w-4 animate-spin" /> : <ImagePlus className="h-4 w-4" />}
                    {importingMenuPhoto ? "Lendo cardápio..." : "Importar por Foto"}
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic"
                      className="hidden"
                      disabled={importingMenuPhoto}
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleImportMenuPhoto(file);
                        e.currentTarget.value = "";
                      }}
                    />
                  </label>
                </div>
              </div>

              {/* Add item toggle */}
              <button
                onClick={() => setShowAddItem(!showAddItem)}
                className="w-full flex items-center justify-between bg-card rounded-xl p-4 border border-border shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Plus className="h-4 w-4 text-primary" />
                  </div>
                  <span className="font-heading font-semibold text-foreground">Adicionar Novo Item</span>
                </div>
                <ChevronDown className={`h-4 w-4 text-muted-foreground transition-transform ${showAddItem ? "rotate-180" : ""}`} />
              </button>

              <AnimatePresence>
                {showAddItem && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="bg-card rounded-xl p-5 border border-border shadow-sm space-y-4">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground">Nome do item *</Label>
                          <Input placeholder="Ex: Hambúrguer Artesanal" value={newItemName} onChange={(e) => setNewItemName(e.target.value)} className="mt-1" />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground">Preço (R$) *</Label>
                          <Input type="number" step="0.01" placeholder="25.00" value={newItemPrice} onChange={(e) => setNewItemPrice(e.target.value)} className="mt-1" />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground">Categoria</Label>
                          <Input placeholder="Ex: Lanches, Bebidas, Sobremesas" value={newItemCategory} onChange={(e) => setNewItemCategory(e.target.value)} className="mt-1" />
                        </div>
                        <div>
                          <Label className="text-xs font-medium text-muted-foreground">Foto do produto</Label>
                          <label className="mt-1 flex items-center gap-2 cursor-pointer border border-border rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
                            <ImagePlus className="h-4 w-4 text-primary flex-shrink-0" />
                            <span className="truncate">{newItemImage ? newItemImage.name : "Clique para escolher"}</span>
                            <input type="file" accept="image/*" className="hidden" onChange={(e) => setNewItemImage(e.target.files?.[0] || null)} />
                          </label>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <Button variant="cta" className="flex-1" onClick={handleAddMenuItem}>
                          <Plus className="h-4 w-4 mr-1" /> Adicionar Item
                        </Button>
                        <Button variant="outline" onClick={() => setShowAddItem(false)}>
                          <X className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Menu items list by category */}
              {menuItems.length === 0 ? (
                <div className="text-center py-16 bg-card rounded-xl border border-border">
                  <Settings className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-muted-foreground font-medium">Cardápio vazio</p>
                  <p className="text-sm text-muted-foreground mt-1">Adicione seus primeiros itens acima</p>
                </div>
              ) : (
                <div className="space-y-4">
                  {categories.map((cat) => {
                    const catItems = menuItems.filter((m) => m.category === cat);
                    return (
                      <div key={cat} className="bg-card rounded-xl border border-border shadow-sm overflow-hidden">
                        <div className="px-4 py-3 bg-muted/50 border-b border-border flex items-center justify-between">
                          <h3 className="font-heading font-semibold text-foreground text-sm">{cat}</h3>
                          <Badge variant="secondary" className="text-xs">{catItems.length} {catItems.length === 1 ? "item" : "itens"}</Badge>
                        </div>
                        <div className="divide-y divide-border">
                          {catItems.map((item) => (
                            <motion.div
                              key={item.id}
                              layout
                              className={`flex items-center gap-3 p-3 transition-opacity ${!item.available ? "opacity-50" : ""}`}
                            >
                              <div className="relative flex-shrink-0">
                                {item.image_url ? (
                                  <img src={item.image_url} alt={item.name} className="w-14 h-14 rounded-lg object-cover" />
                                ) : (
                                  <div className="w-14 h-14 rounded-lg bg-muted flex items-center justify-center">
                                    <ImagePlus className="h-5 w-5 text-muted-foreground/50" />
                                  </div>
                                )}
                                <label className="absolute -bottom-1 -right-1 cursor-pointer w-5 h-5 bg-card border border-border rounded-full flex items-center justify-center hover:bg-muted transition-colors">
                                  <Pencil className="h-2.5 w-2.5 text-muted-foreground" />
                                  <input type="file" accept="image/*" className="hidden" onChange={(e) => { if (e.target.files?.[0]) handleUploadImage(item, e.target.files[0]); }} />
                                </label>
                              </div>
                              <div className="flex-1 min-w-0">
                                <p className="font-medium text-foreground text-sm truncate">{item.name}</p>
                                <p className="text-sm font-bold text-primary">R$ {item.price.toFixed(2)}</p>
                              </div>
                                <div className="flex items-center gap-1.5 flex-shrink-0">
                                <Button variant="outline" size="icon" className="h-7 w-7 text-primary hover:text-primary hover:bg-primary/10" onClick={() => openEditItem(item)}>
                                  <Pencil className="h-3.5 w-3.5" />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className={`text-xs h-7 px-2 ${item.available ? "text-muted-foreground" : "text-emerald-600 border-emerald-300"}`}
                                  onClick={() => handleToggleAvailability(item)}
                                >
                                  {item.available ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                                </Button>
                                <Button variant="ghost" size="icon" className="h-7 w-7 text-destructive hover:text-destructive hover:bg-destructive/10" onClick={() => handleDeleteMenuItem(item.id)}>
                                  <Trash2 className="h-3.5 w-3.5" />
                                </Button>
                              </div>
                            </motion.div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          )}

          {/* === VENDAS === */}
          {activeTab === "vendas" && (
            <motion.div
              key="vendas"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
              className="space-y-4"
            >
              <div className="bg-card rounded-xl p-5 border border-border shadow-sm">
                <div className="flex items-center justify-between mb-5">
                  <div>
                    <h3 className="font-heading font-semibold text-foreground flex items-center gap-2">
                      <BarChart3 className="h-5 w-5 text-primary" /> Vendas de Hoje
                    </h3>
                    <p className="text-xs text-muted-foreground mt-0.5">{new Date().toLocaleDateString("pt-BR", { weekday: "long", day: "2-digit", month: "long" })}</p>
                  </div>
                  <Button variant="outline" size="sm" onClick={fetchDailySales} className="gap-1.5">
                    <RefreshCw className="h-3.5 w-3.5" /> Atualizar
                  </Button>
                </div>

                {salesLoading ? (
                  <div className="space-y-3">
                    {[1,2,3].map(i => <div key={i} className="h-16 bg-muted rounded-lg animate-pulse" />)}
                  </div>
                ) : dailySales.length === 0 ? (
                  <div className="text-center py-12">
                    <ShoppingBag className="h-12 w-12 text-muted-foreground/30 mx-auto mb-3" />
                    <p className="text-muted-foreground font-medium">Nenhuma venda finalizada hoje</p>
                    <p className="text-sm text-muted-foreground mt-1">As vendas aparecerão quando você finalizar mesas</p>
                  </div>
                ) : (
                  <>
                    {/* Summary cards */}
                    <div className="grid grid-cols-3 gap-3 mb-6">
                      <div className="bg-primary/5 border border-primary/20 rounded-xl p-4 text-center">
                        <ShoppingBag className="h-5 w-5 text-primary mx-auto mb-1" />
                        <p className="text-2xl font-heading font-bold text-primary">{dailySales.length}</p>
                        <p className="text-xs text-muted-foreground">Pedidos</p>
                      </div>
                      <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                        <TrendingUp className="h-5 w-5 text-emerald-600 mx-auto mb-1" />
                        <p className="text-2xl font-heading font-bold text-emerald-600">
                          R$ {dailySales.reduce((s, o) => s + o.total, 0).toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">Total do Dia</p>
                      </div>
                      <div className="bg-muted rounded-xl p-4 text-center">
                        <DollarSign className="h-5 w-5 text-muted-foreground mx-auto mb-1" />
                        <p className="text-2xl font-heading font-bold text-foreground">
                          R$ {(dailySales.reduce((s, o) => s + o.total, 0) / dailySales.length).toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">Ticket Médio</p>
                      </div>
                    </div>

                    <h4 className="font-heading font-semibold text-foreground text-sm mb-3 flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-emerald-500" /> Pedidos Finalizados
                    </h4>
                    <div className="space-y-2 max-h-[50vh] overflow-y-auto pr-1">
                      {dailySales.map((sale, idx) => (
                        <motion.div
                          key={sale.orderId}
                          initial={{ opacity: 0, x: -10 }}
                          animate={{ opacity: 1, x: 0 }}
                          transition={{ delay: idx * 0.05 }}
                          className="border border-border rounded-xl p-3.5 hover:bg-muted/30 transition-colors"
                        >
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                              <Clock className="h-3 w-3" /> {sale.time}
                            </span>
                            <span className="font-bold text-emerald-600 text-sm">R$ {sale.total.toFixed(2)}</span>
                          </div>
                          <div className="text-xs text-muted-foreground flex flex-wrap gap-x-2">
                            {sale.items.map((i, iIdx) => (
                              <span key={iIdx} className="flex items-center gap-0.5">
                                <span className="font-medium text-foreground">{i.qty}x</span> {i.name}
                              </span>
                            ))}
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </motion.div>
          )}

          {/* === DEPOIMENTO === */}
          {activeTab === "depoimento" && (
            <motion.div
              key="depoimento"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.2 }}
            >
              <div className="bg-card rounded-xl p-6 border border-border shadow-sm max-w-lg mx-auto">
                <div className="text-center mb-6">
                  <div className="w-14 h-14 bg-amber-50 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Star className="h-7 w-7 text-amber-500 fill-amber-500" />
                  </div>
                  <h3 className="font-heading font-semibold text-foreground text-lg">Deixe seu Depoimento</h3>
                  <p className="text-sm text-muted-foreground mt-1">
                    Seu comentário aparecerá na página inicial do ComandaFácil!
                  </p>
                </div>
                <div className="space-y-4">
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground">Sua avaliação</Label>
                    <div className="flex gap-2 mt-2 justify-center">
                      {[1, 2, 3, 4, 5].map((n) => (
                        <button key={n} onClick={() => setTestimonialRating(n)} className="p-1 hover:scale-110 transition-transform">
                          <Star className={`h-8 w-8 transition-all ${n <= testimonialRating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40"}`} />
                        </button>
                      ))}
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs font-medium text-muted-foreground">Sua mensagem</Label>
                    <Textarea
                      placeholder="Conte como o ComandaFácil ajudou seu restaurante. Seja específico — isso ajuda outros donos a conhecerem o sistema!"
                      value={testimonialMessage}
                      onChange={(e) => setTestimonialMessage(e.target.value)}
                      className="mt-1.5 resize-none"
                      rows={5}
                    />
                    <p className="text-xs text-muted-foreground mt-1 text-right">{testimonialMessage.length}/300</p>
                  </div>
                  <Button
                    variant="cta"
                    className="w-full"
                    onClick={handleSendTestimonial}
                    disabled={sendingTestimonial || !testimonialMessage.trim()}
                  >
                    <Send className="h-4 w-4 mr-2" />
                    {sendingTestimonial ? "Enviando..." : "Enviar Depoimento"}
                  </Button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Table Detail Dialog */}
      <Dialog open={tableDialogOpen} onOpenChange={setTableDialogOpen}>
        <DialogContent className="sm:max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <div className={`w-3 h-3 rounded-full ${statusConfig[selectedTableData?.status || "livre"]?.dot}`} />
              Mesa {selectedTableData?.table_number}
              <Badge variant="outline" className="ml-1 text-xs">
                {statusConfig[selectedTableData?.status || "livre"]?.label}
              </Badge>
            </DialogTitle>
            <DialogDescription>
              {selectedTableData?.status === "livre" ? "Mesa livre — nenhum pedido ativo." : "Gerencie os pedidos desta mesa."}
            </DialogDescription>
          </DialogHeader>

          {selectedTableId && (() => {
            const info = getTableOrderInfo(selectedTableId);
            const activeOrders = getTableActiveOrders(selectedTableId);
            const tableStatus = selectedTableData?.status;

            if (tableStatus === "livre") {
              return (
                <div className="space-y-4 mt-2">
                  <div className="text-center py-6 text-muted-foreground">
                    <CheckCircle className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
                    <p className="text-sm">Mesa disponível para novos clientes.</p>
                  </div>
                  <Button
                    variant="outline"
                    className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                    size="sm"
                    onClick={() => { handleDeleteTable(selectedTableId); setTableDialogOpen(false); }}
                  >
                    <Trash2 className="h-4 w-4 mr-1" /> Remover Mesa
                  </Button>
                </div>
              );
            }

            return (
              <div className="space-y-4 mt-2">
                {/* Items summary */}
                <div className="bg-muted/50 rounded-xl p-4 space-y-2">
                  {info.items.length === 0 ? (
                    <p className="text-sm text-muted-foreground text-center">Nenhum item no pedido</p>
                  ) : (
                    <>
                      {info.items.map((item, i) => (
                        <div key={i} className="flex justify-between text-sm">
                          <span className="text-foreground">{item.quantity}x {item.name}</span>
                          <span className="text-muted-foreground">R$ {item.total.toFixed(2)}</span>
                        </div>
                      ))}
                      <div className="border-t border-border pt-2 flex justify-between font-bold">
                        <span className="text-foreground">Total</span>
                        <span className="text-primary text-lg">R$ {info.total.toFixed(2)}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Order controls */}
                {activeOrders.length > 0 && (
                  <div className="space-y-2">
                    <h4 className="text-sm font-semibold text-foreground">Pedidos Ativos</h4>
                    {activeOrders.map((order) => (
                      <div key={order.id} className="rounded-xl border border-border p-3 space-y-2.5">
                        <div className="flex items-center justify-between">
                          <span className="text-xs text-muted-foreground font-mono">#{order.id.slice(0, 8)}</span>
                          <div className="flex items-center gap-1.5">
                            {(order as any).payment_method && (
                              <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                                {(order as any).payment_method === "cartao" ? "💳 Cartão" : (order as any).payment_method === "pix" ? "📱 Pix" : "💵 Dinheiro"}
                              </span>
                            )}
                            <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                              order.status === "preparando" ? "bg-amber-100 text-amber-700" :
                              order.status === "a_caminho" ? "bg-emerald-100 text-emerald-700" :
                              order.status === "entregue" ? "bg-orange-100 text-orange-700" :
                              order.status === "aberta" ? "bg-blue-100 text-blue-700" :
                              "bg-muted text-muted-foreground"
                            }`}>
                              {order.status === "preparando" ? "🍳 Preparando" :
                               order.status === "a_caminho" ? "🚀 A Caminho" :
                               order.status === "entregue" ? "✅ Entregue" :
                               order.status === "aberta" ? "💰 Conta Aberta" :
                               order.status}
                            </span>
                          </div>
                        </div>
                        {(order as any).notes && (
                          <p className="text-xs text-muted-foreground bg-amber-50 border border-amber-100 rounded-lg px-2.5 py-1.5">
                            📝 <span className="italic">{(order as any).notes}</span>
                          </p>
                        )}
                        <div className="flex gap-2">
                          {order.status === "preparando" && (
                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1" onClick={() => handleUpdateOrderStatus(order.id, "a_caminho")}>
                              <Truck className="h-3.5 w-3.5 mr-1" /> Enviar p/ Mesa
                            </Button>
                          )}
                          {order.status === "a_caminho" && (
                            <Button size="sm" className="bg-orange-500 hover:bg-orange-600 text-white flex-1" onClick={() => handleUpdateOrderStatus(order.id, "entregue")}>
                              <PackageCheck className="h-3.5 w-3.5 mr-1" /> Confirmar Entrega
                            </Button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                <DialogFooter className="gap-2 pt-2">
                  <Button variant="outline" onClick={() => setTableDialogOpen(false)}>Fechar</Button>
                  <Button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white gap-1.5"
                    onClick={handleFinalizeTable}
                  >
                    <CheckCircle className="h-4 w-4" /> Finalizar Mesa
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
            <DialogDescription>Quantas mesas deseja adicionar ao seu estabelecimento?</DialogDescription>
          </DialogHeader>
          <div className="mt-4">
            <Label className="text-foreground font-medium">Quantidade de mesas</Label>
            <Input
              type="number"
              min={1}
              max={100}
              value={newTableCount}
              onChange={(e) => setNewTableCount(e.target.value)}
              className="mt-2 text-center text-2xl font-bold h-14"
              placeholder="1"
            />
            <p className="text-xs text-muted-foreground mt-2 text-center">
              Total atual: {tables.length} mesa{tables.length !== 1 ? "s" : ""}
              {newTableCount && parseInt(newTableCount) > 0 ? ` → ${tables.length + parseInt(newTableCount)} mesas` : ""}
            </p>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setAddTableDialogOpen(false)}>Cancelar</Button>
            <Button variant="cta" className="flex-1" onClick={handleAddTables}>
              <Plus className="h-4 w-4 mr-1" /> Adicionar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Review imported menu items */}
      <Dialog open={importReviewOpen} onOpenChange={(open) => { if (!open && !savingImportedItems) setImportReviewOpen(false); }}>
        <DialogContent className="sm:max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading">Conferir itens extraídos</DialogTitle>
            <DialogDescription>Revise e edite nomes, preços e categorias. Nada será salvo até você confirmar.</DialogDescription>
          </DialogHeader>
          <div className="space-y-3 max-h-[55vh] overflow-y-auto pr-1">
            {importedMenuItems.map((item, index) => (
              <div key={index} className="grid grid-cols-1 sm:grid-cols-[minmax(0,1.4fr)_minmax(100px,0.7fr)_minmax(0,1fr)_auto] gap-2 items-end rounded-xl border border-border p-3">
                <div>
                  <Label className="text-xs">Nome</Label>
                  <Input value={item.name} onChange={(e) => setImportedMenuItems((prev) => prev.map((row, i) => i === index ? { ...row, name: e.target.value } : row))} />
                </div>
                <div>
                  <Label className="text-xs">Preço (R$)</Label>
                  <Input type="number" min="0" step="0.01" placeholder="0,00" value={item.price} onChange={(e) => setImportedMenuItems((prev) => prev.map((row, i) => i === index ? { ...row, price: e.target.value } : row))} />
                </div>
                <div>
                  <Label className="text-xs">Categoria</Label>
                  <Input value={item.category} onChange={(e) => setImportedMenuItems((prev) => prev.map((row, i) => i === index ? { ...row, category: e.target.value } : row))} />
                </div>
                <Button variant="ghost" size="icon" className="text-destructive hover:text-destructive" onClick={() => setImportedMenuItems((prev) => prev.filter((_, i) => i !== index))} aria-label="Remover item">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
            {importedMenuItems.length === 0 && <p className="text-sm text-muted-foreground text-center py-8">Nenhum item na lista. Feche e importe outra foto.</p>}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => setImportReviewOpen(false)} disabled={savingImportedItems}>Cancelar</Button>
            <Button variant="cta" onClick={handleSaveImportedItems} disabled={savingImportedItems || importedMenuItems.length === 0}>
              {savingImportedItems ? <RefreshCw className="h-4 w-4 mr-2 animate-spin" /> : <CheckCircle className="h-4 w-4 mr-2" />}
              {savingImportedItems ? "Salvando..." : "Confirmar e salvar"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Menu Item Dialog */}
      <Dialog open={!!editingItem} onOpenChange={(open) => { if (!open) setEditingItem(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-heading">Editar Item</DialogTitle>
            <DialogDescription>Altere nome, preço, categoria ou foto do item.</DialogDescription>
          </DialogHeader>
          <div className="space-y-4 mt-2">
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Nome *</Label>
              <Input value={editName} onChange={(e) => setEditName(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Preço (R$) *</Label>
              <Input type="number" step="0.01" value={editPrice} onChange={(e) => setEditPrice(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Categoria</Label>
              <Input value={editCategory} onChange={(e) => setEditCategory(e.target.value)} className="mt-1" />
            </div>
            <div>
              <Label className="text-xs font-medium text-muted-foreground">Nova foto (opcional)</Label>
              <div className="flex items-center gap-3 mt-1">
                {editingItem?.image_url && !editImage && (
                  <img src={editingItem.image_url} alt="" className="w-14 h-14 rounded-lg object-cover" />
                )}
                {editImage && (
                  <div className="w-14 h-14 rounded-lg bg-primary/10 flex items-center justify-center">
                    <ImagePlus className="h-5 w-5 text-primary" />
                  </div>
                )}
                <label className="flex-1 flex items-center gap-2 cursor-pointer border border-border rounded-md px-3 py-2 text-sm text-muted-foreground hover:bg-muted transition-colors">
                  <ImagePlus className="h-4 w-4 text-primary flex-shrink-0" />
                  <span className="truncate">{editImage ? editImage.name : "Trocar foto"}</span>
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => setEditImage(e.target.files?.[0] || null)} />
                </label>
              </div>
            </div>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setEditingItem(null)}>Cancelar</Button>
            <Button variant="cta" className="flex-1" onClick={handleEditMenuItem} disabled={editSaving}>
              {editSaving ? <RefreshCw className="h-4 w-4 animate-spin mr-1" /> : <CheckCircle className="h-4 w-4 mr-1" />}
              Salvar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
