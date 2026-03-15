import { useState, useCallback } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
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
  Plus,
  Minus,
  ArrowLeft,
  CreditCard,
  ClipboardList,
} from "lucide-react";

type TableStatus = "livre" | "ocupada" | "aberta";

interface MenuItem {
  name: string;
  price: number;
  qty: number;
}

interface TableData {
  id: number;
  status: TableStatus;
  items: MenuItem[];
}

const MENU_ITEMS = [
  { name: "Refrigerante", price: 6.0 },
  { name: "Suco Natural", price: 8.0 },
  { name: "Cerveja", price: 9.5 },
  { name: "Água", price: 4.0 },
  { name: "Porção Batata Frita", price: 28.0 },
  { name: "Prato Executivo", price: 32.0 },
  { name: "Pizza Grande", price: 55.0 },
  { name: "Hambúrguer", price: 25.0 },
  { name: "Salada", price: 18.0 },
  { name: "Sobremesa", price: 15.0 },
];

const statusConfig: Record<TableStatus, { bg: string; dot: string; label: string }> = {
  livre: { bg: "border-success/30 bg-success/5", dot: "bg-success", label: "Livre" },
  ocupada: { bg: "border-warning/30 bg-warning/5", dot: "bg-warning", label: "Ocupada" },
  aberta: { bg: "border-primary/30 bg-primary/5", dot: "bg-primary", label: "Conta Aberta" },
};

const Dashboard = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const count = Math.min(Math.max(parseInt(searchParams.get("mesas") || "12"), 1), 100);

  const [tables, setTables] = useState<TableData[]>(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i + 1,
      status: "livre" as TableStatus,
      items: [],
    }))
  );

  const [selectedTable, setSelectedTable] = useState<number | null>(null);
  const [orderDialogOpen, setOrderDialogOpen] = useState(false);
  const [closeDialogOpen, setCloseDialogOpen] = useState(false);
  const [orderItems, setOrderItems] = useState<MenuItem[]>([]);

  const getTotal = (items: MenuItem[]) =>
    items.reduce((sum, item) => sum + item.price * item.qty, 0);

  const selectedTableData = tables.find((t) => t.id === selectedTable);

  const handleTableClick = (tableId: number) => {
    setSelectedTable(tableId);
    const table = tables.find((t) => t.id === tableId);
    if (table) {
      if (table.status === "livre") {
        // Open order dialog to start
        setOrderItems(MENU_ITEMS.map((m) => ({ ...m, qty: 0 })));
        setOrderDialogOpen(true);
      } else {
        // Show existing order - allow adding more or closing
        setOrderItems(
          MENU_ITEMS.map((m) => {
            const existing = table.items.find((i) => i.name === m.name);
            return { ...m, qty: existing?.qty || 0 };
          })
        );
        setOrderDialogOpen(true);
      }
    }
  };

  const handleSendOrder = () => {
    const activeItems = orderItems.filter((i) => i.qty > 0);
    if (activeItems.length === 0) return;

    setTables((prev) =>
      prev.map((t) =>
        t.id === selectedTable
          ? { ...t, status: "aberta" as TableStatus, items: activeItems }
          : t
      )
    );
    setOrderDialogOpen(false);
  };

  const handleCloseTable = () => {
    setTables((prev) =>
      prev.map((t) =>
        t.id === selectedTable
          ? { ...t, status: "livre" as TableStatus, items: [] }
          : t
      )
    );
    setCloseDialogOpen(false);
    setOrderDialogOpen(false);
  };

  const updateQty = useCallback((name: string, delta: number) => {
    setOrderItems((prev) =>
      prev.map((item) =>
        item.name === name ? { ...item, qty: Math.max(0, item.qty + delta) } : item
      )
    );
  }, []);

  const occupiedCount = tables.filter((t) => t.status !== "livre").length;
  const totalRevenue = tables.reduce((sum, t) => sum + getTotal(t.items), 0);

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
            <span className="font-heading font-bold text-foreground">ComandaFácil</span>
          </div>
          <div className="flex items-center gap-4 text-sm">
            <span className="hidden sm:inline text-muted-foreground">
              <span className="font-semibold text-foreground">{occupiedCount}</span> mesas ocupadas
            </span>
            <span className="text-muted-foreground">
              Total: <span className="font-semibold text-primary">R$ {totalRevenue.toFixed(2)}</span>
            </span>
          </div>
        </div>
      </header>

      {/* Legend */}
      <div className="container mx-auto px-4 py-4">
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
            const cfg = statusConfig[table.status];
            const total = getTotal(table.items);
            return (
              <button
                key={table.id}
                onClick={() => handleTableClick(table.id)}
                className={`relative rounded-xl border-2 ${cfg.bg} p-4 flex flex-col items-center gap-1 transition-all duration-300 hover:scale-105 hover:shadow-card-hover cursor-pointer`}
              >
                <span className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${cfg.dot} animate-pulse-dot`} />
                <span className="font-heading font-bold text-foreground text-sm">
                  Mesa {table.id}
                </span>
                <span className="text-[10px] text-muted-foreground">{cfg.label}</span>
                {total > 0 && (
                  <span className="text-xs font-bold text-primary mt-1">
                    R$ {total.toFixed(2)}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Order Dialog */}
      <Dialog open={orderDialogOpen} onOpenChange={setOrderDialogOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-heading flex items-center gap-2">
              <ClipboardList className="h-5 w-5 text-primary" />
              Mesa {selectedTable} — Pedido
            </DialogTitle>
            <DialogDescription>
              {selectedTableData?.status === "livre"
                ? "Adicione itens para abrir a mesa."
                : "Edite o pedido ou feche a conta."}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-2 mt-2">
            {orderItems.map((item) => (
              <div
                key={item.name}
                className="flex items-center justify-between rounded-lg border border-border p-3"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">
                    R$ {item.price.toFixed(2)}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateQty(item.name, -1)}
                  >
                    <Minus className="h-3 w-3" />
                  </Button>
                  <span className="w-6 text-center text-sm font-semibold text-foreground">
                    {item.qty}
                  </span>
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8"
                    onClick={() => updateQty(item.name, 1)}
                  >
                    <Plus className="h-3 w-3" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          <div className="mt-4 flex items-center justify-between border-t border-border pt-4">
            <span className="font-heading font-bold text-foreground">Total</span>
            <span className="font-heading font-bold text-primary text-xl">
              R$ {getTotal(orderItems.filter((i) => i.qty > 0)).toFixed(2)}
            </span>
          </div>

          <DialogFooter className="flex flex-col sm:flex-row gap-2 mt-4">
            {selectedTableData?.status !== "livre" && (
              <Button
                variant="outline"
                className="flex-1"
                onClick={() => {
                  setOrderDialogOpen(false);
                  setCloseDialogOpen(true);
                }}
              >
                <CreditCard className="h-4 w-4 mr-2" />
                Fechar Conta
              </Button>
            )}
            <Button variant="cta" className="flex-1" onClick={handleSendOrder}>
              Enviar Pedido
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Close Account Dialog */}
      <Dialog open={closeDialogOpen} onOpenChange={setCloseDialogOpen}>
        <DialogContent className="sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="font-heading">Fechar Conta — Mesa {selectedTable}</DialogTitle>
            <DialogDescription>
              Confirme o fechamento da conta.
            </DialogDescription>
          </DialogHeader>

          {selectedTableData && (
            <div className="space-y-2 mt-2">
              {selectedTableData.items.map((item) => (
                <div key={item.name} className="flex justify-between text-sm">
                  <span className="text-foreground">
                    {item.qty}x {item.name}
                  </span>
                  <span className="text-muted-foreground">
                    R$ {(item.price * item.qty).toFixed(2)}
                  </span>
                </div>
              ))}
              <div className="border-t border-border pt-3 flex justify-between font-bold">
                <span className="text-foreground">Total</span>
                <span className="text-primary text-lg">
                  R$ {getTotal(selectedTableData.items).toFixed(2)}
                </span>
              </div>
            </div>
          )}

          <DialogFooter className="mt-4">
            <Button variant="outline" onClick={() => setCloseDialogOpen(false)}>
              Cancelar
            </Button>
            <Button variant="cta" onClick={handleCloseTable}>
              Confirmar Pagamento
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Dashboard;
