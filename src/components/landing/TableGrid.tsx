import { useState, useEffect } from "react";

type TableStatus = "livre" | "ocupada" | "aberta";

interface TableData {
  id: number;
  status: TableStatus;
  value?: number;
}

const initialTables: TableData[] = [
  { id: 1, status: "livre" },
  { id: 2, status: "ocupada", value: 87.5 },
  { id: 3, status: "aberta", value: 142.0 },
  { id: 4, status: "livre" },
  { id: 5, status: "aberta", value: 56.9 },
  { id: 6, status: "ocupada", value: 210.0 },
  { id: 7, status: "livre" },
  { id: 8, status: "ocupada", value: 45.0 },
  { id: 9, status: "aberta", value: 320.5 },
  { id: 10, status: "livre" },
  { id: 11, status: "ocupada", value: 95.0 },
  { id: 12, status: "livre" },
];

const statusColors: Record<TableStatus, string> = {
  livre: "bg-success",
  ocupada: "bg-warning",
  aberta: "bg-primary",
};

const statusLabels: Record<TableStatus, string> = {
  livre: "Livre",
  ocupada: "Ocupada",
  aberta: "Conta Aberta",
};

const TableGrid = () => {
  const [tables, setTables] = useState(initialTables);

  useEffect(() => {
    const interval = setInterval(() => {
      setTables((prev) =>
        prev.map((t) => {
          if (Math.random() > 0.85) {
            const statuses: TableStatus[] = ["livre", "ocupada", "aberta"];
            const newStatus = statuses[Math.floor(Math.random() * 3)];
            return {
              ...t,
              status: newStatus,
              value: newStatus === "livre" ? undefined : Math.round(Math.random() * 300 * 10) / 10,
            };
          }
          return t;
        })
      );
    }, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="bg-card rounded-2xl p-6 shadow-card-hover">
      <div className="flex items-center justify-between mb-6">
        <h3 className="font-heading font-semibold text-foreground">Mapa de Mesas</h3>
        <div className="flex gap-3 text-xs">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-success" /> Livre</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-warning" /> Ocupada</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-full bg-primary" /> Aberta</span>
        </div>
      </div>
      <div className="grid grid-cols-4 gap-3">
        {tables.map((table) => (
          <div
            key={table.id}
            className="relative rounded-xl border border-border p-3 flex flex-col items-center transition-all duration-500"
          >
            <span className={`absolute top-2 right-2 w-2.5 h-2.5 rounded-full ${statusColors[table.status]} animate-pulse-dot`} />
            <span className="font-heading font-bold text-foreground text-sm">Mesa {table.id}</span>
            <span className="text-xs text-muted-foreground mt-1">{statusLabels[table.status]}</span>
            {table.value && (
              <span className="text-xs font-semibold text-foreground mt-1">
                R$ {table.value.toFixed(2)}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TableGrid;
