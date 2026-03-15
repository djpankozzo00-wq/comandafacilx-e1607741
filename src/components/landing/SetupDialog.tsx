import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UtensilsCrossed } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface SetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SetupDialog = ({ open, onOpenChange }: SetupDialogProps) => {
  const [step, setStep] = useState<"choice" | "register" | "login">("choice");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [tableCount, setTableCount] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleRegister = async () => {
    if (!name.trim() || !password.trim()) {
      setError("Preencha todos os campos.");
      return;
    }
    const count = parseInt(tableCount);
    if (!count || count < 1 || count > 100) {
      setError("Informe de 1 a 100 mesas.");
      return;
    }

    setLoading(true);
    setError("");

    // Check if name already exists
    const { data: existing } = await supabase
      .from("establishments")
      .select("id")
      .eq("name", name.trim())
      .maybeSingle();

    if (existing) {
      setError("Já existe um estabelecimento com esse nome.");
      setLoading(false);
      return;
    }

    // Create establishment
    const { data: est, error: estError } = await supabase
      .from("establishments")
      .insert({ name: name.trim(), password: password.trim() })
      .select()
      .single();

    if (estError || !est) {
      setError("Erro ao criar estabelecimento.");
      setLoading(false);
      return;
    }

    // Create tables
    const tablesToInsert = Array.from({ length: count }, (_, i) => ({
      table_number: i + 1,
      status: "livre",
      establishment_id: est.id,
    }));
    await supabase.from("restaurant_tables").insert(tablesToInsert);

    sessionStorage.setItem("establishment_id", est.id);
    sessionStorage.setItem("establishment_name", est.name);
    setLoading(false);
    onOpenChange(false);
    toast.success("Estabelecimento criado! Bem-vindo!");
    navigate("/dashboard");
  };

  const handleLogin = async () => {
    if (!name.trim() || !password.trim()) {
      setError("Preencha todos os campos.");
      return;
    }

    setLoading(true);
    setError("");

    const { data: est } = await supabase
      .from("establishments")
      .select("*")
      .eq("name", name.trim())
      .eq("password", password.trim())
      .maybeSingle();

    if (!est) {
      setError("Nome ou senha incorretos.");
      setLoading(false);
      return;
    }

    // Check if active and paid
    if (!est.active || new Date(est.paid_until) <= new Date()) {
      setError("Seu acesso está suspenso. Entre em contato com o administrador.");
      setLoading(false);
      return;
    }

    sessionStorage.setItem("establishment_id", est.id);
    sessionStorage.setItem("establishment_name", est.name);
    setLoading(false);
    onOpenChange(false);
    toast.success(`Bem-vindo, ${est.name}!`);
    navigate("/dashboard");
  };

  const reset = () => {
    setStep("choice");
    setName("");
    setPassword("");
    setTableCount("");
    setError("");
  };

  return (
    <Dialog open={open} onOpenChange={(v) => { onOpenChange(v); if (!v) reset(); }}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <UtensilsCrossed className="h-6 w-6 text-primary" />
            <DialogTitle className="font-heading text-xl">
              {step === "choice" ? "Começar" : step === "register" ? "Criar Conta" : "Entrar"}
            </DialogTitle>
          </div>
          <DialogDescription>
            {step === "choice"
              ? "Você já tem uma conta ou quer criar uma nova?"
              : step === "register"
              ? "Crie sua conta de estabelecimento."
              : "Entre com os dados do seu estabelecimento."}
          </DialogDescription>
        </DialogHeader>

        {step === "choice" && (
          <div className="mt-4 flex flex-col gap-3">
            <Button variant="cta" size="xl" onClick={() => setStep("register")}>
              CRIAR CONTA (15 dias grátis)
            </Button>
            <Button variant="outline" size="xl" onClick={() => setStep("login")}>
              JÁ TENHO CONTA
            </Button>
          </div>
        )}

        {step === "register" && (
          <div className="mt-4 space-y-4">
            <div>
              <Label className="text-foreground font-medium">Nome do Estabelecimento</Label>
              <Input
                placeholder="Ex: Restaurante do João"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-foreground font-medium">Senha de Acesso</Label>
              <Input
                type="password"
                placeholder="Crie uma senha"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-foreground font-medium">Quantidade de Mesas</Label>
              <Input
                type="number"
                min={1}
                max={100}
                placeholder="Ex: 20"
                value={tableCount}
                onChange={(e) => { setTableCount(e.target.value); setError(""); }}
                className="mt-1"
              />
            </div>
            {error && <p className="text-sm text-primary">{error}</p>}
            <Button variant="cta" size="xl" className="w-full" onClick={handleRegister} disabled={loading}>
              {loading ? "Criando..." : "CRIAR ESTABELECIMENTO"}
            </Button>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => { setStep("choice"); setError(""); }}>
              Voltar
            </Button>
          </div>
        )}

        {step === "login" && (
          <div className="mt-4 space-y-4">
            <div>
              <Label className="text-foreground font-medium">Nome do Estabelecimento</Label>
              <Input
                placeholder="Nome exato do seu estabelecimento"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                className="mt-1"
              />
            </div>
            <div>
              <Label className="text-foreground font-medium">Senha</Label>
              <Input
                type="password"
                placeholder="Sua senha"
                value={password}
                onChange={(e) => { setPassword(e.target.value); setError(""); }}
                onKeyDown={(e) => e.key === "Enter" && handleLogin()}
                className="mt-1"
              />
            </div>
            {error && <p className="text-sm text-primary">{error}</p>}
            <Button variant="cta" size="xl" className="w-full" onClick={handleLogin} disabled={loading}>
              {loading ? "Entrando..." : "ENTRAR"}
            </Button>
            <Button variant="ghost" size="sm" className="w-full" onClick={() => { setStep("choice"); setError(""); }}>
              Voltar
            </Button>
          </div>
        )}

        {step !== "choice" && (
          <p className="text-xs text-center text-muted-foreground mt-2">
            {step === "register"
              ? "Você ganha 15 dias grátis. Após esse período, R$ 75,00 a cada 15 dias."
              : "Seu ID único será exibido no painel após login."}
          </p>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default SetupDialog;
