import { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useEstablishments, type Establishment, isEstablishmentActive } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Shield, ArrowLeft, Power, PowerOff, Clock, DollarSign, Search, Copy, CalendarPlus,
  Plus, MinusCircle, Users, RefreshCw, TrendingUp, Activity, CheckCircle2, XCircle,
  MessageSquarePlus, Trash2, Eye, EyeOff, Key, Calendar, Hash, UtensilsCrossed,
  ShoppingBag, Table2, Wifi, WifiOff, ChevronRight, Link as LinkIcon, Zap,
} from "lucide-react";
import { toast } from "sonner";
import { motion, AnimatePresence } from "framer-motion";

const SUPER_ADMIN_PASSWORD = "031";

function useCountdown(paidUntil: string | undefined) {
  const [tick, setTick] = useState(Date.now());
  useEffect(() => {
    const interval = setInterval(() => setTick(Date.now()), 1000);
    return () => clearInterval(interval);
  }, []);

  if (!paidUntil) return { daysLeft: 0, countdown: "—", expired: true };
  const diff = new Date(paidUntil).getTime() - tick;
  const expired = diff <= 0;
  const d = Math.max(0, Math.floor(diff / (1000 * 60 * 60 * 24)));
  const h = Math.max(0, Math.floor((diff / (1000 * 60 * 60)) % 24));
  const m = Math.max(0, Math.floor((diff / (1000 * 60)) % 60));
  const s = Math.max(0, Math.floor((diff / 1000) % 60));
  const countdown = expired ? "0d 00h 00m 00s"
    : `${d}d ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
  return { daysLeft: d, countdown, expired };
}

interface EstablishmentDetailDialogProps {
  estId: string | null;
  onClose: () => void;
  onRefreshList: () => void;
}

function EstablishmentDetailDialog({ estId, onClose, onRefreshList }: EstablishmentDetailDialogProps) {
  const [est, setEst] = useState<Establishment | null>(null);
  const [loading, setLoading] = useState(true);
  const [tablesCount, setTablesCount] = useState(0);
  const [menuCount, setMenuCount] = useState(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [closedOrdersCount, setClosedOrdersCount] = useState(0);
  const [sessionCount, setSessionCount] = useState(0);
  const [showPassword, setShowPassword] = useState(false);
  const [renewDays, setRenewDays] = useState("15");
  const [showRenew, setShowRenew] = useState(false);
  const [saving, setSaving] = useState(false);

  const { daysLeft, countdown, expired } = useCountdown(est?.paid_until);
  const isActive = est ? isEstablishmentActive(est) : false;

  const fetchAll = async (id: string) => {
    const [estRes, tablesRes, menuRes, ordersRes, sessRes] = await Promise.all([
      supabase.from("establishments").select("*").eq("id", id).single(),
      supabase.from("restaurant_tables").select("id", { count: "exact", head: true }).eq("establishment_id", id),
      supabase.from("menu_items").select("id", { count: "exact", head: true }).eq("establishment_id", id),
      supabase.from("orders").select("id,status").eq("establishment_id", id),
      supabase.from("active_sessions")
        .select("id", { count: "exact", head: true })
        .eq("establishment_id", id)
        .gte("last_seen_at", new Date(Date.now() - 30000).toISOString()),
    ]);
    if (estRes.data) setEst(estRes.data as Establishment);
    setTablesCount(tablesRes.count || 0);
    setMenuCount(menuRes.count || 0);
    const orders = ordersRes.data || [];
    setActiveOrdersCount(orders.filter((o) => o.status !== "fechado").length);
    setClosedOrdersCount(orders.filter((o) => o.status === "fechado").length);
    setSessionCount(sessRes.count || 0);
    setLoading(false);
  };

  useEffect(() => {
    if (!estId) return;
    setLoading(true);
    setShowPassword(false);
    setShowRenew(false);
    fetchAll(estId);

    const ch = supabase
      .channel(`detail-est-${estId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "establishments", filter: `id=eq.${estId}` }, () => fetchAll(estId))
      .on("postgres_changes", { event: "*", schema: "public", table: "restaurant_tables", filter: `establishment_id=eq.${estId}` }, () => fetchAll(estId))
      .on("postgres_changes", { event: "*", schema: "public", table: "menu_items", filter: `establishment_id=eq.${estId}` }, () => fetchAll(estId))
      .on("postgres_changes", { event: "*", schema: "public", table: "orders", filter: `establishment_id=eq.${estId}` }, () => fetchAll(estId))
      .subscribe();

    const sessionInterval = setInterval(() => estId && fetchAll(estId), 5000);

    return () => {
      supabase.removeChannel(ch);
      clearInterval(sessionInterval);
    };
  }, [estId]);

  const copy = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copiado!`);
  };

  const handleToggleActive = async () => {
    if (!est) return;
    setSaving(true);
    await supabase.from("establishments").update({ active: !est.active }).eq("id", est.id);
    await fetchAll(est.id);
    onRefreshList();
    setSaving(false);
    toast.success(est.active ? "Estabelecimento desativado!" : "Estabelecimento ativado!");
  };

  const handleQuickRenew = async (days: number) => {
    if (!est) return;
    setSaving(true);
    const base = new Date(est.paid_until) > new Date() ? new Date(est.paid_until) : new Date();
    const newDate = new Date(base.getTime() + days * 24 * 60 * 60 * 1000);
    await supabase.from("establishments").update({ paid_until: newDate.toISOString(), active: true }).eq("id", est.id);
    await fetchAll(est.id);
    onRefreshList();
    setSaving(false);
    toast.success(`+${days} dias adicionados!`);
  };

  const handleRemoveDays = async (days: number) => {
    if (!est) return;
    setSaving(true);
    const newDate = new Date(new Date(est.paid_until).getTime() - days * 24 * 60 * 60 * 1000);
    await supabase.from("establishments").update({ paid_until: newDate.toISOString() }).eq("id", est.id);
    await fetchAll(est.id);
    onRefreshList();
    setSaving(false);
    toast.success(`-${days} dia(s) removido(s)!`);
  };

  const handleManualRenew = async () => {
    if (!est) return;
    const days = parseInt(renewDays);
    if (!days || days < 1) { toast.error("Informe dias válidos."); return; }
    await handleQuickRenew(days);
    setShowRenew(false);
  };

  const customerLink = est ? `${window.location.origin}/cliente?est=${est.id}` : "";

  if (!estId) return null;

  return (
    <Dialog open={!!estId} onOpenChange={(v) => { if (!v) onClose(); }}>
      <DialogContent className="sm:max-w-lg max-h-[92vh] overflow-y-auto p-0">
        {/* Header */}
        <div className={`px-6 pt-6 pb-4 border-b border-border ${isActive ? "bg-emerald-50/60" : "bg-destructive/5"}`}>
          <div className="flex items-center gap-3">
            <div className={`w-3 h-3 rounded-full flex-shrink-0 ${isActive ? "bg-emerald-500 animate-pulse" : "bg-destructive"}`} />
            <DialogTitle className="font-heading text-xl truncate flex-1">
              {loading ? "Carregando..." : est?.name}
            </DialogTitle>
            {!loading && (
              <Badge
                className={`text-[11px] font-bold flex-shrink-0 ${isActive ? "bg-emerald-100 text-emerald-700 border border-emerald-300" : "bg-destructive/10 text-destructive border border-destructive/30"}`}
              >
                {isActive ? "● ATIVO" : "○ INATIVO"}
              </Badge>
            )}
          </div>
          <DialogDescription className="text-xs mt-1 flex items-center gap-1.5">
            <Zap className="h-3 w-3 text-primary" />
            Dados em tempo real — atualiza a cada 5 segundos
          </DialogDescription>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-16">
            <div className="flex flex-col items-center gap-3">
              <RefreshCw className="h-7 w-7 animate-spin text-primary" />
              <p className="text-sm text-muted-foreground">Carregando dados...</p>
            </div>
          </div>
        ) : est ? (
          <div className="px-6 py-4 space-y-4">

            {/* Live countdown */}
            <div className={`rounded-2xl p-5 text-center border-2 ${
              expired ? "border-destructive/40 bg-destructive/10" :
              daysLeft <= 3 ? "border-amber-300 bg-amber-50" :
              "border-emerald-300 bg-emerald-50"
            }`}>
              <p className={`text-xs font-semibold uppercase tracking-wider mb-2 ${expired ? "text-destructive" : daysLeft <= 3 ? "text-amber-700" : "text-emerald-700"}`}>
                {expired ? "Plano Expirado" : "Tempo Restante do Plano"}
              </p>
              <p className={`font-mono text-3xl font-bold tabular-nums tracking-tight ${expired ? "text-destructive" : daysLeft <= 3 ? "text-amber-700" : "text-emerald-700"}`}>
                {countdown}
              </p>
              <div className="flex items-center justify-center gap-2 mt-2">
                <Clock className={`h-3.5 w-3.5 ${expired ? "text-destructive/60" : "text-muted-foreground"}`} />
                <p className={`text-sm font-medium ${expired ? "text-destructive/80" : "text-muted-foreground"}`}>
                  {expired ? "Acesso bloqueado" : `${daysLeft} dia${daysLeft !== 1 ? "s" : ""} restante${daysLeft !== 1 ? "s" : ""}`}
                </p>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Vence em: {new Date(est.paid_until).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })} às {new Date(est.paid_until).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
              </p>
            </div>

            {/* Users online */}
            <div className={`rounded-xl border p-4 flex items-center gap-3 ${sessionCount > 0 ? "bg-emerald-50 border-emerald-200" : "bg-muted/30 border-border"}`}>
              {sessionCount > 0
                ? <Wifi className="h-5 w-5 text-emerald-600 flex-shrink-0" />
                : <WifiOff className="h-5 w-5 text-muted-foreground flex-shrink-0" />
              }
              <div className="flex-1">
                <p className={`font-semibold text-sm ${sessionCount > 0 ? "text-emerald-700" : "text-muted-foreground"}`}>
                  {sessionCount > 0 ? `${sessionCount} usuário${sessionCount !== 1 ? "s" : ""} online agora` : "Nenhum usuário online"}
                </p>
                <p className="text-[11px] text-muted-foreground">Sessões ativas nos últimos 30 segundos</p>
              </div>
              {sessionCount > 0 && (
                <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse flex-shrink-0" />
              )}
            </div>

            {/* Stats grid */}
            <div className="grid grid-cols-2 gap-2">
              {[
                { icon: Table2, label: "Mesas", value: tablesCount, color: "text-blue-600", bg: "bg-blue-50 border-blue-200" },
                { icon: UtensilsCrossed, label: "Cardápio", value: menuCount, color: "text-violet-600", bg: "bg-violet-50 border-violet-200" },
                { icon: ShoppingBag, label: "Pedidos Ativos", value: activeOrdersCount, color: "text-amber-600", bg: "bg-amber-50 border-amber-200" },
                { icon: CheckCircle2, label: "Pedidos Fechados", value: closedOrdersCount, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
              ].map(({ icon: Icon, label, value, color, bg }) => (
                <div key={label} className={`rounded-xl border p-3 ${bg} text-center`}>
                  <Icon className={`h-4 w-4 ${color} mx-auto mb-1`} />
                  <p className={`text-2xl font-heading font-bold tabular-nums ${color}`}>{value}</p>
                  <p className="text-[11px] text-muted-foreground">{label}</p>
                </div>
              ))}
            </div>

            {/* Info rows */}
            <div className="rounded-xl border border-border bg-card divide-y divide-border text-sm overflow-hidden">
              {/* ID */}
              <div className="flex items-center gap-3 px-4 py-3">
                <Hash className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">ID</p>
                  <p className="font-mono text-xs text-foreground break-all">{est.id}</p>
                </div>
                <button onClick={() => copy(est.id, "ID")} className="p-1.5 hover:bg-muted rounded-md transition-colors flex-shrink-0">
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>

              {/* Password */}
              <div className="flex items-center gap-3 px-4 py-3">
                <Key className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Senha de Acesso</p>
                  <p className="font-mono text-sm text-foreground">
                    {showPassword ? est.password : "•".repeat(Math.min(est.password.length, 14))}
                  </p>
                </div>
                <div className="flex gap-1 flex-shrink-0">
                  <button onClick={() => setShowPassword(!showPassword)} className="p-1.5 hover:bg-muted rounded-md transition-colors">
                    {showPassword ? <EyeOff className="h-3.5 w-3.5 text-muted-foreground" /> : <Eye className="h-3.5 w-3.5 text-muted-foreground" />}
                  </button>
                  <button onClick={() => copy(est.password, "Senha")} className="p-1.5 hover:bg-muted rounded-md transition-colors">
                    <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </div>
              </div>

              {/* Expiration */}
              <div className="flex items-center gap-3 px-4 py-3">
                <Clock className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Vencimento</p>
                  <p className={`text-sm font-semibold ${expired ? "text-destructive" : daysLeft <= 3 ? "text-amber-600" : "text-foreground"}`}>
                    {new Date(est.paid_until).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
                  </p>
                  <p className="text-[11px] text-muted-foreground">
                    {new Date(est.paid_until).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <button onClick={() => copy(new Date(est.paid_until).toLocaleDateString("pt-BR"), "Data de vencimento")} className="p-1.5 hover:bg-muted rounded-md transition-colors flex-shrink-0">
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>

              {/* Created at */}
              <div className="flex items-center gap-3 px-4 py-3">
                <Calendar className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Criado em</p>
                  <p className="text-sm text-foreground">
                    {new Date(est.created_at).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })}
                  </p>
                </div>
              </div>

              {/* Status */}
              <div className="flex items-center gap-3 px-4 py-3">
                <Activity className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Status</p>
                  <p className={`text-sm font-semibold ${isActive ? "text-emerald-600" : "text-destructive"}`}>
                    {isActive ? "Ativo e dentro do prazo" : est.active ? "Ativo mas prazo expirado" : "Desativado manualmente"}
                  </p>
                </div>
              </div>

              {/* Customer link */}
              <div className="flex items-center gap-3 px-4 py-3">
                <LinkIcon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider">Link do Cliente</p>
                  <p className="text-xs text-foreground truncate font-mono">{customerLink}</p>
                </div>
                <button onClick={() => copy(customerLink, "Link do cliente")} className="p-1.5 hover:bg-muted rounded-md transition-colors flex-shrink-0">
                  <Copy className="h-3.5 w-3.5 text-muted-foreground" />
                </button>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2">
              <p className="text-[10px] uppercase font-semibold text-muted-foreground tracking-wider px-0.5">Ações Rápidas</p>

              {/* Toggle active */}
              <Button
                className={`w-full h-10 gap-2 ${est.active ? "border-destructive/40 text-destructive hover:bg-destructive/10" : "bg-emerald-600 hover:bg-emerald-700 text-white border-0"}`}
                variant={est.active ? "outline" : "default"}
                onClick={handleToggleActive}
                disabled={saving}
              >
                {saving ? <RefreshCw className="h-4 w-4 animate-spin" /> : est.active ? <PowerOff className="h-4 w-4" /> : <Power className="h-4 w-4" />}
                {est.active ? "Desligar Estabelecimento" : "Ligar Estabelecimento"}
              </Button>

              {/* Quick renew buttons */}
              <div className="grid grid-cols-3 gap-2">
                {[15, 30, 45].map((days) => (
                  <Button
                    key={days}
                    size="sm"
                    className="bg-primary hover:bg-primary/90 text-white h-9 gap-1"
                    onClick={() => handleQuickRenew(days)}
                    disabled={saving}
                  >
                    <Plus className="h-3.5 w-3.5" /> +{days}d
                  </Button>
                ))}
              </div>

              {/* Remove / manual */}
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1 text-destructive hover:text-destructive hover:bg-destructive/10 border-destructive/30"
                  onClick={() => handleRemoveDays(1)}
                  disabled={saving}
                >
                  <MinusCircle className="h-3.5 w-3.5" /> -1 dia
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="h-9 gap-1"
                  onClick={() => setShowRenew(!showRenew)}
                >
                  <CalendarPlus className="h-3.5 w-3.5" /> Manual
                </Button>
              </div>

              {/* Manual renew input */}
              <AnimatePresence>
                {showRenew && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: "auto" }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="flex gap-2 pt-1">
                      <Input
                        type="number"
                        min={1}
                        value={renewDays}
                        onChange={(e) => setRenewDays(e.target.value)}
                        className="h-9 text-center font-bold"
                        placeholder="Dias"
                      />
                      <Button size="sm" className="h-9 px-4" onClick={handleManualRenew} disabled={saving}>
                        {saving ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <CheckCircle2 className="h-3.5 w-3.5" />}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        ) : (
          <p className="text-center text-muted-foreground py-10">Estabelecimento não encontrado.</p>
        )}

        <div className="px-6 pb-6">
          <Button variant="outline" className="w-full" onClick={onClose}>Fechar</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

const SuperAdminPage = () => {
  const navigate = useNavigate();
  const { establishments, loading, refetch } = useEstablishments();
  const [search, setSearch] = useState("");
  const [selectedEst, setSelectedEst] = useState<Establishment | null>(null);
  const [renewDays, setRenewDays] = useState("15");
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [filter, setFilter] = useState<"all" | "active" | "inactive">("all");
  const [insertingTestimonial, setInsertingTestimonial] = useState(false);
  const [cleanupDialogOpen, setCleanupDialogOpen] = useState(false);
  const [cleanupDays, setCleanupDays] = useState("7");
  const [cleaningUp, setCleaningUp] = useState(false);
  const [detailEstId, setDetailEstId] = useState<string | null>(null);

  const FAKE_NAMES = [
    "Restaurante Sabor & Arte", "Cantina Bella Massa", "Churrascaria Fogo Nobre",
    "Bistrô da Praça", "Sushi Kento", "Pizzaria Don Marco",
    "Bar e Grill Tropical", "Padaria Pão Dourado", "Café com Letras",
    "Espetinho do Zé", "Boteco do Mané", "Taqueria El Fuego",
    "Hamburgueria Prime", "Creperia La Belle", "Restaurante Tempero Caseiro",
  ];

  const FAKE_MESSAGES = [
    "Sistema incrível! Nossos pedidos ficaram muito mais organizados.",
    "Melhor investimento que fizemos pro nosso restaurante. Recomendo!",
    "Os clientes adoraram poder fazer pedidos pelo celular. Muito prático!",
    "Reduziu o tempo de atendimento pela metade. Sensacional!",
    "O controle de mesas em tempo real mudou nosso fluxo de trabalho.",
    "Antes perdíamos pedidos no papel, agora tudo digital e sem erro.",
    "Nosso faturamento aumentou 30% com a agilidade do sistema.",
    "Interface bonita e simples. Clientes sempre elogiam.",
    "Não volto mais pro papel! ComandaFácil é essencial.",
    "Excelente custo-benefício, vale cada centavo.",
    "Já indiquei pra 3 amigos donos de restaurante. Todos aprovaram!",
    "Suporte excelente, sempre respondem rápido quando preciso.",
  ];

  const insertFakeTestimonial = async () => {
    setInsertingTestimonial(true);
    const name = FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)];
    const message = FAKE_MESSAGES[Math.floor(Math.random() * FAKE_MESSAGES.length)];
    const rating = Math.random() < 0.7 ? 5 : Math.random() < 0.5 ? 4 : 3;
    const { error } = await supabase.from("testimonials").insert({ author_name: name, message, rating });
    setInsertingTestimonial(false);
    if (error) { toast.error("Erro ao inserir depoimento"); return; }
    toast.success("Depoimento fake inserido com sucesso!");
  };

  useEffect(() => {
    const sessionKey = sessionStorage.getItem("super_admin_session_key") || crypto.randomUUID();
    sessionStorage.setItem("super_admin_session_key", sessionKey);

    const ping = async () => {
      await supabase.from("active_sessions").upsert(
        { session_key: sessionKey, establishment_id: null, page: "super_admin", last_seen_at: new Date().toISOString() },
        { onConflict: "session_key" }
      );
    };
    ping();
    const interval = setInterval(ping, 10000);
    return () => {
      clearInterval(interval);
      supabase.from("active_sessions").delete().eq("session_key", sessionKey).then(() => {});
    };
  }, []);

  useEffect(() => {
    const fetchSessions = async () => {
      const cutoff = new Date(Date.now() - 30000).toISOString();
      const { count } = await supabase
        .from("active_sessions")
        .select("*", { count: "exact", head: true })
        .gte("last_seen_at", cutoff);
      setActiveSessionsCount(count || 0);
    };
    fetchSessions();
    const interval = setInterval(fetchSessions, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    const cleanup = async () => {
      const cutoff = new Date(Date.now() - 60000).toISOString();
      await supabase.from("active_sessions").delete().lt("last_seen_at", cutoff);
    };
    const interval = setInterval(cleanup, 30000);
    return () => clearInterval(interval);
  }, []);

  const toggleActive = async (est: Establishment) => {
    await supabase.from("establishments").update({ active: !est.active }).eq("id", est.id);
    refetch();
    toast.success(est.active ? "Estabelecimento desativado!" : "Estabelecimento ativado!");
  };

  const quickRenew = async (est: Establishment, days: number) => {
    const currentPaidUntil = new Date(est.paid_until);
    const baseDate = currentPaidUntil > new Date() ? currentPaidUntil : new Date();
    const newPaidUntil = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
    await supabase.from("establishments").update({ paid_until: newPaidUntil.toISOString(), active: true }).eq("id", est.id);
    refetch();
    toast.success(`+${days} dias adicionados para ${est.name}!`);
  };

  const removeDays = async (est: Establishment, days: number) => {
    const currentPaidUntil = new Date(est.paid_until);
    const newPaidUntil = new Date(currentPaidUntil.getTime() - days * 24 * 60 * 60 * 1000);
    await supabase.from("establishments").update({ paid_until: newPaidUntil.toISOString() }).eq("id", est.id);
    refetch();
    toast.success(`-${days} dia(s) removido(s) de ${est.name}!`);
  };

  const renewAccess = async () => {
    if (!selectedEst) return;
    const days = parseInt(renewDays);
    if (!days || days < 1) { toast.error("Informe dias válidos."); return; }
    const currentPaidUntil = new Date(selectedEst.paid_until);
    const baseDate = currentPaidUntil > new Date() ? currentPaidUntil : new Date();
    const newPaidUntil = new Date(baseDate.getTime() + days * 24 * 60 * 60 * 1000);
    await supabase.from("establishments").update({ paid_until: newPaidUntil.toISOString(), active: true }).eq("id", selectedEst.id);
    refetch();
    setRenewDialogOpen(false);
    toast.success(`Acesso renovado por ${days} dias!`);
  };

  const copyId = (id: string) => {
    navigator.clipboard.writeText(id);
    toast.success("ID copiado!");
  };

  const handleCleanupInactive = async () => {
    const days = parseInt(cleanupDays);
    if (!days || days < 1) { toast.error("Informe dias válidos."); return; }
    setCleaningUp(true);
    const cutoffDate = new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
    const toDelete = establishments.filter(
      (e) => !isEstablishmentActive(e) && new Date(e.paid_until).toISOString() < cutoffDate
    );
    if (toDelete.length === 0) {
      toast.info(`Nenhum estabelecimento inativo há mais de ${days} dias.`);
      setCleaningUp(false);
      return;
    }
    const ids = toDelete.map((e) => e.id);
    await supabase.from("active_sessions").delete().in("establishment_id", ids);
    await supabase.from("order_items").delete().in("order_id",
      (await supabase.from("orders").select("id").in("establishment_id", ids)).data?.map((o) => o.id) || []
    );
    await supabase.from("orders").delete().in("establishment_id", ids);
    await supabase.from("restaurant_tables").delete().in("establishment_id", ids);
    await supabase.from("menu_items").delete().in("establishment_id", ids);
    await supabase.from("testimonials").delete().in("establishment_id", ids);
    await supabase.from("establishments").delete().in("id", ids);
    refetch();
    setCleaningUp(false);
    setCleanupDialogOpen(false);
    toast.success(`${toDelete.length} estabelecimento(s) removido(s)!`);
  };

  const activeCount = establishments.filter((e) => isEstablishmentActive(e)).length;
  const inactiveCount = establishments.length - activeCount;

  const baseFiltered = establishments.filter((e) => {
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase());
    if (!matchSearch) return false;
    if (filter === "active") return isEstablishmentActive(e);
    if (filter === "inactive") return !isEstablishmentActive(e);
    return true;
  });

  const filtered = [...baseFiltered].sort((a, b) => {
    const aActive = isEstablishmentActive(a);
    const bActive = isEstablishmentActive(b);
    if (aActive !== bActive) return aActive ? 1 : -1;
    return new Date(a.paid_until).getTime() - new Date(b.paid_until).getTime();
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <div className="flex flex-col items-center gap-3">
          <Shield className="h-10 w-10 text-primary animate-pulse" />
          <p className="text-sm text-muted-foreground">Carregando painel administrativo...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary">
      <header className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                <Shield className="h-4 w-4 text-primary" />
              </div>
              <span className="font-heading font-bold text-foreground">Super Admin</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-2 bg-emerald-50 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-full">
              <Activity className="h-3.5 w-3.5" />
              <span className="font-bold text-sm">{activeSessionsCount}</span>
              <span className="text-xs hidden sm:inline">online</span>
              <RefreshCw className="h-3 w-3 animate-spin opacity-60" style={{ animationDuration: "3s" }} />
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={insertFakeTestimonial}
              disabled={insertingTestimonial}
              className="gap-1.5"
            >
              <MessageSquarePlus className="h-3.5 w-3.5" />
              <span className="hidden sm:inline text-xs">Depoimento</span>
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setCleanupDialogOpen(true)}
              className="gap-1.5 text-destructive border-destructive/30 hover:bg-destructive/10"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline text-xs">Limpar</span>
            </Button>
            <Button variant="outline" size="sm" onClick={refetch} className="gap-1.5">
              <RefreshCw className="h-3.5 w-3.5" />
              <span className="hidden sm:inline text-xs">Atualizar</span>
            </Button>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6 max-w-4xl">
        {/* Stats */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-6">
          {[
            { label: "Total", value: establishments.length, icon: Users, color: "text-foreground", bg: "bg-card" },
            { label: "Ativos", value: activeCount, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
            { label: "Inativos", value: inactiveCount, icon: XCircle, color: "text-destructive", bg: "bg-destructive/5 border-destructive/20" },
            { label: "Online Agora", value: activeSessionsCount, icon: Activity, color: "text-emerald-600", bg: "bg-emerald-50 border-emerald-200" },
          ].map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.08 }}
              className={`${stat.bg} rounded-xl p-4 border shadow-sm text-center`}
            >
              <stat.icon className={`h-5 w-5 ${stat.color} mx-auto mb-1`} />
              <p className={`text-2xl font-heading font-bold ${stat.color}`}>{stat.value}</p>
              <p className="text-xs text-muted-foreground mt-0.5">{stat.label}</p>
            </motion.div>
          ))}
        </div>

        {/* Revenue estimate */}
        <div className="bg-card rounded-xl p-4 border border-border shadow-sm mb-5 flex items-center gap-3">
          <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center flex-shrink-0">
            <TrendingUp className="h-5 w-5 text-primary" />
          </div>
          <div>
            <p className="text-sm font-semibold text-foreground">Receita Potencial Mensal</p>
            <p className="text-xs text-muted-foreground">Baseado nos estabelecimentos ativos</p>
          </div>
          <div className="ml-auto text-right">
            <p className="text-xl font-heading font-bold text-primary">
              R$ {(activeCount * 75 * 2).toLocaleString("pt-BR")}
            </p>
            <p className="text-xs text-muted-foreground">{activeCount} × R$ 75,00 × 2</p>
          </div>
        </div>

        {/* Search & filter */}
        <div className="flex gap-2 mb-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome ou ID..."
              className="pl-10 bg-card"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex gap-1 bg-card border border-border rounded-lg p-1">
            {(["all", "active", "inactive"] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${
                  filter === f ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {f === "all" ? "Todos" : f === "active" ? "Ativos" : "Inativos"}
              </button>
            ))}
          </div>
        </div>

        {/* Establishments list */}
        <div className="space-y-3">
          <AnimatePresence>
            {filtered.map((est, idx) => {
              const active = isEstablishmentActive(est);
              const daysLeft = Math.max(0, Math.ceil((new Date(est.paid_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
              const expired = new Date(est.paid_until) <= new Date();
              const urgent = daysLeft <= 3 && !expired;

              return (
                <motion.div
                  key={est.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ delay: idx * 0.04 }}
                  className={`bg-card rounded-xl border shadow-sm transition-all ${
                    !active ? "border-destructive/30 opacity-80" :
                    urgent ? "border-amber-300" :
                    "border-border"
                  }`}
                >
                  {/* Clickable detail row */}
                  <div
                    role="button"
                    tabIndex={0}
                    onClick={() => setDetailEstId(est.id)}
                    onKeyDown={(e) => e.key === "Enter" && setDetailEstId(est.id)}
                    className="w-full flex items-center gap-3 px-4 pt-4 pb-2 text-left hover:bg-muted/30 transition-colors rounded-t-xl group cursor-pointer"
                  >
                    <div className={`w-2 h-full min-h-[40px] rounded-full flex-shrink-0 ${active ? "bg-emerald-500" : "bg-destructive"}`} />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h3 className="font-heading font-semibold text-foreground truncate">{est.name}</h3>
                        {!active && (
                          <Badge variant="destructive" className="text-[10px] px-1.5 py-0.5">INATIVO</Badge>
                        )}
                        {urgent && active && (
                          <Badge className="text-[10px] px-1.5 py-0.5 bg-amber-100 text-amber-700 border-amber-300">URGENTE</Badge>
                        )}
                      </div>
                      <button
                        onClick={(e) => { e.stopPropagation(); copyId(est.id); }}
                        className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-0.5 transition-colors"
                      >
                        <Copy className="h-3 w-3" />
                        <span className="font-mono">{est.id.slice(0, 14)}...</span>
                      </button>
                      <div className="flex flex-wrap items-center gap-3 mt-2">
                        <span className={`flex items-center gap-1 text-xs font-medium ${expired ? "text-destructive" : daysLeft <= 5 ? "text-amber-600" : "text-muted-foreground"}`}>
                          <Clock className="h-3 w-3" />
                          {expired ? "Expirado" : `${daysLeft} dias restantes`}
                        </span>
                        <span className="flex items-center gap-1 text-xs text-muted-foreground">
                          <DollarSign className="h-3 w-3" />
                          R$ 75,00 / 15 dias
                        </span>
                        <span className="text-[11px] text-muted-foreground">
                          Vence: {new Date(est.paid_until).toLocaleDateString("pt-BR")}
                        </span>
                      </div>
                    </div>
                    <div className="flex items-center gap-1 text-muted-foreground group-hover:text-foreground transition-colors flex-shrink-0">
                      <Eye className="h-3.5 w-3.5" />
                      <ChevronRight className="h-4 w-4" />
                    </div>
                  </div>

                  {/* Action buttons */}
                  <div className="flex flex-wrap gap-1.5 px-4 pb-4 pt-1">
                    <Button
                      variant={est.active ? "outline" : "default"}
                      size="sm"
                      className={`h-7 text-xs px-2.5 ${!est.active ? "bg-emerald-600 hover:bg-emerald-700 text-white border-0" : ""}`}
                      onClick={() => toggleActive(est)}
                    >
                      {est.active ? <PowerOff className="h-3 w-3 mr-1" /> : <Power className="h-3 w-3 mr-1" />}
                      {est.active ? "Desligar" : "Ligar"}
                    </Button>
                    <Button
                      size="sm"
                      className="h-7 text-xs px-2.5 bg-primary hover:bg-primary/90 text-white"
                      onClick={() => quickRenew(est, 15)}
                    >
                      <Plus className="h-3 w-3 mr-1" /> +15 dias
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => removeDays(est, 1)}
                    >
                      <MinusCircle className="h-3 w-3 mr-1" /> -1 dia
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2.5"
                      onClick={() => { setSelectedEst(est); setRenewDays("15"); setRenewDialogOpen(true); }}
                    >
                      <CalendarPlus className="h-3 w-3 mr-1" /> Manual
                    </Button>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>

          {filtered.length === 0 && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-14 bg-card rounded-xl border border-border"
            >
              <Search className="h-10 w-10 text-muted-foreground/30 mx-auto mb-3" />
              <p className="text-muted-foreground font-medium">Nenhum estabelecimento encontrado</p>
              {search && <p className="text-sm text-muted-foreground mt-1">Tente outro termo de busca</p>}
            </motion.div>
          )}
        </div>
      </div>

      {/* Detail Dialog */}
      <EstablishmentDetailDialog
        estId={detailEstId}
        onClose={() => setDetailEstId(null)}
        onRefreshList={refetch}
      />

      {/* Renew Dialog */}
      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Renovação Manual</DialogTitle>
            <DialogDescription className="font-semibold text-foreground">{selectedEst?.name}</DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-4">
            <div>
              <Label className="text-foreground font-medium">Dias de acesso a adicionar</Label>
              <Input
                type="number"
                min={1}
                value={renewDays}
                onChange={(e) => setRenewDays(e.target.value)}
                className="mt-1.5 text-center text-xl font-bold h-12"
                placeholder="15"
              />
            </div>
            <div className="bg-muted/50 rounded-lg p-3 space-y-1 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Dias</span>
                <span className="font-semibold">{renewDays || 0} dias</span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Valor</span>
                <span className="font-bold text-primary">R$ {((parseInt(renewDays) || 0) / 15 * 75).toFixed(2)}</span>
              </div>
              {selectedEst && (
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Novo vencimento</span>
                  <span className="font-semibold text-xs">
                    {(() => {
                      const base = new Date(selectedEst.paid_until) > new Date() ? new Date(selectedEst.paid_until) : new Date();
                      const newDate = new Date(base.getTime() + (parseInt(renewDays) || 0) * 24 * 60 * 60 * 1000);
                      return newDate.toLocaleDateString("pt-BR");
                    })()}
                  </span>
                </div>
              )}
            </div>
          </div>
          <DialogFooter className="mt-4 gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setRenewDialogOpen(false)}>Cancelar</Button>
            <Button variant="cta" className="flex-1" onClick={renewAccess}>
              <CheckCircle2 className="h-4 w-4 mr-1" /> Confirmar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Cleanup Dialog */}
      <Dialog open={cleanupDialogOpen} onOpenChange={setCleanupDialogOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <Trash2 className="h-5 w-5" /> Limpar Inativos
            </DialogTitle>
            <DialogDescription>
              Remove permanentemente estabelecimentos inativos há mais de X dias, incluindo mesas, pedidos, cardápio e dados relacionados.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <Label>Inativos há quantos dias?</Label>
            <Input
              type="number"
              min="1"
              value={cleanupDays}
              onChange={(e) => setCleanupDays(e.target.value)}
              placeholder="Ex: 7"
            />
            <p className="text-xs text-muted-foreground">
              Serão removidos estabelecimentos cujo plano expirou há mais de {cleanupDays || "?"} dias e estão inativos.
            </p>
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setCleanupDialogOpen(false)}>Cancelar</Button>
            <Button
              variant="destructive"
              className="flex-1"
              onClick={handleCleanupInactive}
              disabled={cleaningUp}
            >
              {cleaningUp ? <RefreshCw className="h-4 w-4 mr-1 animate-spin" /> : <Trash2 className="h-4 w-4 mr-1" />}
              Apagar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminPage;
