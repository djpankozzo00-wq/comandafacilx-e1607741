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
import { Shield } from "lucide-react";

interface AdminAccessDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const ADMIN_PASSWORD = "031";

const AdminAccessDialog = ({ open, onOpenChange }: AdminAccessDialogProps) => {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleAccess = () => {
    if (password === ADMIN_PASSWORD) {
      onOpenChange(false);
      setPassword("");
      setError("");
      // Store admin session
      sessionStorage.setItem("admin_authenticated", "true");
      navigate("/dashboard");
    } else {
      setError("Senha incorreta.");
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <Shield className="h-6 w-6 text-primary" />
            <DialogTitle className="font-heading text-xl">Acesso Administrativo</DialogTitle>
          </div>
          <DialogDescription>
            Digite a senha para acessar o painel.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="adminPassword" className="text-foreground font-medium">
              Senha
            </Label>
            <Input
              id="adminPassword"
              type="password"
              placeholder="••••"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleAccess()}
              className="mt-2 text-lg h-12"
            />
            {error && <p className="text-sm text-primary mt-1">{error}</p>}
          </div>

          <Button variant="cta" size="xl" className="w-full" onClick={handleAccess}>
            ENTRAR
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default AdminAccessDialog;
