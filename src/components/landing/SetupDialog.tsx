import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { UtensilsCrossed, AlertCircle } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface SetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const REGISTERED_KEY = "cf_registered_est";

const SetupDialog = ({ open, onOpenChange }: SetupDialogProps) => {
  const [step, setStep] = useState<"choice" | "register" | "login">("choice");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [tableCount, setTableCount] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [expiredEstName, setExpiredEstName] = useState("");
  const navigate = useNavigate();

  const [alreadyRegistered, setAlreadyRegistered] = useState(
    () => !!localStorage.getItem(REGISTERED_KEY)
  );

  // The device lock can point to an establishment that no longer exists
  // (e.g. removed by the admin). In that case, release the lock so the
  // customer is able to register again.
  useEffect(() => {
    if (!open) return;
    const storedId = localStorage.getItem(REGISTERED_KEY);
    if (!storedId) {
      setAlreadyRegistered(false);
      return;
    }
    let cancelled = false;
    supabase
      .from("establishments")
      .select("id")
      .eq("id", storedId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (cancelled || error) return;
        if (!data) {
          localStorage.removeItem(REGISTERED_KEY);
          setAlreadyRegistered(false);
        } else {
          setAlreadyRegistered(true);
        }
      });
    return () => { cancelled = true; };
  }, [open]);

  const handleRegister = async () => {
    // Device lock check
    if (alreadyRegistered) {
      setError("Este dispositivo já possui uma conta cadastrada. Use 'Já tenho conta' para entrar.");
      return;
    }

    if (!name.trim() || !password.trim()) {
      setError("Preencha todos os campos.");
      return;
    }
    if (name.trim().length > 60) {
      setError("Nome muito longo (máx. 60 caracteres).");
      return;
    }
    if (password.trim().length < 3) {
      setError("Senha deve ter pelo menos 3 caracteres.");
      return;
    }
    const count = parseInt(tableCount);
    if (!count || count < 1 || count > 100) {
      setError("Informe de 1 a 100 mesas.");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Check if name already exists
      const { data: existing, error: checkError } = await supabase
        .from("establishments")
        .select("id")
        .eq("name", name.trim())
        .limit(1);

      if (checkError) {
        console.error("Erro ao verificar nome:", checkError);
        setError("Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.");
        return;
      }

      if (existing && existing.length > 0) {
        setError("Já existe um estabelecimento com esse nome. Escolha outro nome.");
        return;
      }

      // Create establishment
      const { data: est, error: estError } = await supabase
        .from("establishments")
        .insert({ name: name.trim(), password: password.trim() })
        .select()
        .single();

      if (estError || !est) {
        console.error("Erro ao criar estabelecimento:", estError);
        setError("Erro ao criar estabelecimento. Tente novamente em instantes.");
        return;
      }

      // Create tables
      const tablesToInsert = Array.from({ length: count }, (_, i) => ({
        table_number: i + 1,
        status: "livre",
        establishment_id: est.id,
      }));
      const { error: tablesError } = await supabase.from("restaurant_tables").insert(tablesToInsert);
      if (tablesError) {
        console.error("Erro ao criar mesas:", tablesError);
        toast.error("Conta criada, mas houve um erro ao criar as mesas. Adicione-as pelo painel.");
      }

      // Lock device - store establishment ID
      localStorage.setItem(REGISTERED_KEY, est.id);

      sessionStorage.setItem("establishment_id", est.id);
      sessionStorage.setItem("establishment_name", est.name);
      onOpenChange(false);
      toast.success("Estabelecimento criado! Bem-vindo!");
      navigate("/dashboard");
    } catch (err) {
      console.error("Erro inesperado no cadastro:", err);
      setError("Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.");
    } finally {
      setLoading(false);
    }
  };

  const handleLogin = async () => {
    if (!name.trim() || !password.trim()) {
      setError("Preencha todos os campos.");
      return;
    }

    setLoading(true);
    setError("");

    let est = null;
    try {
      const { data, error: loginError } = await supabase
        .from("establishments")
        .select("*")
        .eq("name", name.trim())
        .eq("password", password.trim())
        .limit(1)
        .maybeSingle();
      if (loginError) throw loginError;
      est = data;
    } catch (err) {
      console.error("Erro ao entrar:", err);
      setError("Não foi possível conectar ao servidor. Verifique sua internet e tente novamente.");
      setLoading(false);
      return;
    }

    if (!est) {
      setError("Nome ou senha incorretos.");
      setLoading(false);
      return;
    }

    if (!est.active || new Date(est.paid_until) <= new Date()) {
      setError("expired");
      setExpiredEstName(est.name);
      setLoading(false);
      return;
    }

    // Also save device lock on login
    localStorage.setItem(REGISTERED_KEY, est.id);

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
    setExpiredEstName("");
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
            {alreadyRegistered ? (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20">
                <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                <p className="text-sm text-foreground">
                  Este dispositivo já possui uma conta cadastrada. Use o botão abaixo para entrar.
                </p>
              </div>
            ) : (
              <Button variant="cta" size="xl" onClick={() => setStep("register")}>
                CRIAR CONTA (15 dias grátis)
              </Button>
            )}
            <Button variant={alreadyRegistered ? "cta" : "outline"} size="xl" onClick={() => setStep("login")}>
              JÁ TENHO CONTA
            </Button>
          </div>
        )}

        {step === "register" && (
          <div className="mt-4 space-y-4">
            {alreadyRegistered && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-warning/10 border border-warning/20">
                <AlertCircle className="h-5 w-5 text-warning shrink-0 mt-0.5" />
                <p className="text-sm text-foreground">
                  Este dispositivo já possui uma conta. Você não pode criar outra.
                </p>
              </div>
            )}
            <div>
              <Label className="text-foreground font-medium">Nome do Estabelecimento</Label>
              <Input
                placeholder="Ex: Restaurante do João"
                value={name}
                onChange={(e) => { setName(e.target.value); setError(""); }}
                className="mt-1"
                disabled={alreadyRegistered}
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
                disabled={alreadyRegistered}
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
                disabled={alreadyRegistered}
              />
            </div>
            {error && <p className="text-sm text-primary">{error}</p>}
            <Button variant="cta" size="xl" className="w-full" onClick={handleRegister} disabled={loading || alreadyRegistered}>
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
            {error && error !== "expired" && <p className="text-sm text-primary">{error}</p>}
            {error === "expired" && (
              <div className="rounded-xl border-2 border-destructive/50 bg-destructive/10 p-4 space-y-3">
                <p className="text-sm font-semibold text-destructive">Seu plano expirou!</p>
                <p className="text-xs text-muted-foreground">Renove pelo WhatsApp para voltar a usar o sistema.</p>
                <a
                  href={`https://wa.me/5577920049252?text=${encodeURIComponent(`Olá! Gostaria de renovar o acesso do meu estabelecimento "${expiredEstName}". Plano R$ 75,00 / 15 dias.`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-center gap-2 bg-[#25D366] hover:bg-[#1da851] text-white font-bold py-3 px-4 rounded-xl transition-colors text-sm w-full"
                >
                  <svg viewBox="0 0 24 24" className="h-5 w-5 fill-current"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347z"/><path d="M12 0C5.373 0 0 5.373 0 12c0 2.625.846 5.059 2.284 7.034L.789 23.492a.75.75 0 00.917.918l4.462-1.494A11.943 11.943 0 0012 24c6.627 0 12-5.373 12-12S18.627 0 12 0zm0 22c-2.237 0-4.308-.744-5.975-1.999l-.417-.312-2.648.886.886-2.648-.312-.417A9.935 9.935 0 012 12C2 6.486 6.486 2 12 2s10 4.486 10 10-4.486 10-10 10z"/></svg>
                  Renovar pelo WhatsApp
                </a>
              </div>
            )}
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
