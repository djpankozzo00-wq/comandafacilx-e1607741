import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useEstablishments, type Establishment, isEstablishmentActive } from "@/hooks/useRestaurant";
import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Shield, ArrowLeft, Power, PowerOff, Clock, DollarSign, Search, Copy, CalendarPlus, Plus, MinusCircle, Users, RefreshCw,
} from "lucide-react";
import { toast } from "sonner";

const SuperAdminPage = () => {
  const navigate = useNavigate();
  const { establishments, loading, refetch } = useEstablishments();
  const [search, setSearch] = useState("");
  const [selectedEst, setSelectedEst] = useState<Establishment | null>(null);
  const [renewDays, setRenewDays] = useState("15");
  const [renewDialogOpen, setRenewDialogOpen] = useState(false);
  const [activeSessionsCount, setActiveSessionsCount] = useState(0);
  const [lastRefresh, setLastRefresh] = useState(new Date());

  // Real-time active sessions counter
  useEffect(() => {
    const fetchSessions = async () => {
      const cutoff = new Date(Date.now() - 30000).toISOString(); // last 30s
      const { count } = await supabase
        .from("active_sessions")
        .select("*", { count: "exact", head: true })
        .gte("last_seen_at", cutoff);
      setActiveSessionsCount(count || 0);
      setLastRefresh(new Date());
    };
    fetchSessions();
    const interval = setInterval(fetchSessions, 3000);
    return () => clearInterval(interval);
  }, []);

  // Cleanup old sessions periodically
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

  const filtered = establishments.filter((e) =>
    e.name.toLowerCase().includes(search.toLowerCase()) || e.id.toLowerCase().includes(search.toLowerCase())
  );

  const activeCount = establishments.filter((e) => isEstablishmentActive(e)).length;

  if (loading) {
    return (
      <div className="min-h-screen bg-secondary flex items-center justify-center">
        <Shield className="h-10 w-10 text-primary animate-pulse-dot" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary">
      <header className="bg-card border-b border-border sticky top-0 z-40">
        <div className="container mx-auto flex items-center justify-between h-14 px-4">
          <div className="flex items-center gap-3">
            <Button variant="ghost" size="icon" onClick={() => navigate("/")}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <Shield className="h-5 w-5 text-primary" />
            <span className="font-heading font-bold text-foreground">Super Admin</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 bg-success/10 text-success px-3 py-1.5 rounded-full">
              <Users className="h-4 w-4" />
              <span className="font-bold text-sm">{activeSessionsCount}</span>
              <RefreshCw className="h-3 w-3 animate-spin" style={{ animationDuration: '3s' }} />
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-6">
        {/* Stats */}
        <div className="grid grid-cols-4 gap-3 mb-6">
          <div className="bg-card rounded-xl p-4 shadow-card text-center">
            <p className="text-2xl font-heading font-bold text-foreground">{establishments.length}</p>
            <p className="text-xs text-muted-foreground">Total</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-card text-center">
            <p className="text-2xl font-heading font-bold text-success">{activeCount}</p>
            <p className="text-xs text-muted-foreground">Ativos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-card text-center">
            <p className="text-2xl font-heading font-bold text-primary">{establishments.length - activeCount}</p>
            <p className="text-xs text-muted-foreground">Inativos</p>
          </div>
          <div className="bg-card rounded-xl p-4 shadow-card text-center">
            <p className="text-2xl font-heading font-bold text-success">{activeSessionsCount}</p>
            <p className="text-xs text-muted-foreground">Online</p>
          </div>
        </div>

        {/* Search */}
        <div className="relative mb-4">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input placeholder="Buscar por nome ou ID..." className="pl-10" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        {/* Establishments list */}
        <div className="space-y-3">
          {filtered.map((est) => {
            const active = isEstablishmentActive(est);
            const daysLeft = Math.max(0, Math.ceil((new Date(est.paid_until).getTime() - Date.now()) / (1000 * 60 * 60 * 24)));
            const expired = new Date(est.paid_until) <= new Date();

            return (
              <div key={est.id} className={`bg-card rounded-xl p-4 shadow-card border-l-4 ${active ? "border-l-success" : "border-l-primary"}`}>
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h3 className="font-heading font-semibold text-foreground">{est.name}</h3>
                      {!active && (
                        <span className="text-[10px] bg-primary/10 text-primary px-2 py-0.5 rounded-full font-semibold">INATIVO</span>
                      )}
                    </div>
                    <button onClick={() => copyId(est.id)} className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground mt-1">
                      <Copy className="h-3 w-3" /> {est.id.slice(0, 12)}...
                    </button>
                    <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Clock className="h-3 w-3" />{expired ? "Expirado" : `${daysLeft} dias restantes`}</span>
                      <span className="flex items-center gap-1"><DollarSign className="h-3 w-3" />R$ 75,00 / 15 dias</span>
                    </div>
                    <p className="text-[10px] text-muted-foreground mt-1">Vencimento: {new Date(est.paid_until).toLocaleDateString("pt-BR")}</p>
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button variant={est.active ? "outline" : "default"} size="sm" onClick={() => toggleActive(est)}>
                      {est.active ? <PowerOff className="h-3 w-3 mr-1" /> : <Power className="h-3 w-3 mr-1" />}
                      {est.active ? "Desligar" : "Ligar"}
                    </Button>
                    <Button variant="default" size="sm" onClick={() => quickRenew(est, 15)}>
                      <Plus className="h-3 w-3 mr-1" /> +15 dias
                    </Button>
                    <Button variant="destructive" size="sm" onClick={() => removeDays(est, 1)}>
                      <MinusCircle className="h-3 w-3 mr-1" /> -1 dia
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => { setSelectedEst(est); setRenewDays("15"); setRenewDialogOpen(true); }}>
                      <CalendarPlus className="h-3 w-3 mr-1" /> Manual
                    </Button>
                  </div>
                </div>
              </div>
            );
          })}

          {filtered.length === 0 && (
            <div className="text-center py-10"><p className="text-muted-foreground">Nenhum estabelecimento encontrado.</p></div>
          )}
        </div>
      </div>

      {/* Renew Dialog */}
      <Dialog open={renewDialogOpen} onOpenChange={setRenewDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Renovação Manual</DialogTitle>
            <DialogDescription>{selectedEst?.name}</DialogDescription>
          </DialogHeader>
          <div className="mt-4 space-y-3">
            <div>
              <Label className="text-foreground font-medium">Dias de acesso</Label>
              <Input type="number" min={1} value={renewDays} onChange={(e) => setRenewDays(e.target.value)} className="mt-1" />
            </div>
            <p className="text-sm text-muted-foreground">Valor: R$ {((parseInt(renewDays) || 0) / 15 * 75).toFixed(2)}</p>
          </div>
          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setRenewDialogOpen(false)}>Cancelar</Button>
            <Button variant="cta" onClick={renewAccess}>Confirmar Renovação</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default SuperAdminPage;
