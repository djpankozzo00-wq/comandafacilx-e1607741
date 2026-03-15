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

interface SetupDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

const SetupDialog = ({ open, onOpenChange }: SetupDialogProps) => {
  const [tableCount, setTableCount] = useState("");
  const [error, setError] = useState("");
  const navigate = useNavigate();

  const handleStart = () => {
    const count = parseInt(tableCount);
    if (!count || count < 1 || count > 100) {
      setError("Informe um número entre 1 e 100.");
      return;
    }
    onOpenChange(false);
    navigate(`/dashboard?mesas=${count}`);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2 mb-2">
            <UtensilsCrossed className="h-6 w-6 text-primary" />
            <DialogTitle className="font-heading text-xl">Configurar Restaurante</DialogTitle>
          </div>
          <DialogDescription>
            Informe quantas mesas tem no seu estabelecimento para começar.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-4 space-y-4">
          <div>
            <Label htmlFor="tableCount" className="text-foreground font-medium">
              Quantidade de mesas
            </Label>
            <Input
              id="tableCount"
              type="number"
              min={1}
              max={100}
              placeholder="Ex: 20"
              value={tableCount}
              onChange={(e) => {
                setTableCount(e.target.value);
                setError("");
              }}
              onKeyDown={(e) => e.key === "Enter" && handleStart()}
              className="mt-2 text-lg h-12"
            />
            {error && <p className="text-sm text-primary mt-1">{error}</p>}
          </div>

          <Button variant="cta" size="xl" className="w-full" onClick={handleStart}>
            INICIAR OPERAÇÃO
          </Button>
          <p className="text-xs text-center text-muted-foreground">
            Você pode alterar a quantidade depois.
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default SetupDialog;
