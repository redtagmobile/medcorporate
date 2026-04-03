import { format } from "date-fns";
import { ptBR } from "date-fns/locale";
import { History, User } from "lucide-react";
import { Badge } from "@/components/ui/badge";

const typeLabels: Record<
  string,
  { label: string; color: string }
> = {
  profissional: { label: "Profissional", color: "bg-blue-100 text-blue-800" },
  clinica: { label: "Clínica", color: "bg-purple-100 text-purple-800" },
  admin: { label: "Administrador", color: "bg-orange-100 text-orange-800" },
  superadmin: { label: "Super Admin", color: "bg-red-100 text-red-800" },
};

export type EditHistoryEntry = {
  edited_by?: string;
  edited_by_type?: string;
  edited_at?: string;
  reason?: string;
  fields_changed?: string;
};

export type EditHistoryPanelProps = {
  editHistory?: EditHistoryEntry[];
};

export default function EditHistoryPanel({ editHistory = [] }: EditHistoryPanelProps) {
  if (!editHistory || editHistory.length === 0) return null;

  return (
    <section className="mt-6 border-t pt-4">
      <h3 className="flex items-center gap-2 text-sm font-semibold text-slate-700 mb-3">
        <History className="w-4 h-4" />
        Histórico de Edições
      </h3>
      <div className="space-y-3">
        {editHistory.map((entry, idx) => {
          const key = entry.edited_by_type ?? "";
          const typeInfo = typeLabels[key] ?? {
            label: entry.edited_by_type ?? "",
            color: "bg-gray-100 text-gray-800",
          };
          return (
            <div
              key={idx}
              className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-sm"
            >
              <div className="flex items-center gap-2 mb-1 flex-wrap">
                <User className="w-3 h-3 text-slate-500" />
                <span className="font-medium text-slate-700">
                  {entry.edited_by}
                </span>
                <Badge className={`text-xs ${typeInfo.color}`}>
                  {typeInfo.label}
                </Badge>
                <span className="text-slate-400 text-xs ml-auto">
                  {entry.edited_at
                    ? format(
                        new Date(entry.edited_at),
                        "dd/MM/yyyy 'às' HH:mm",
                        { locale: ptBR }
                      )
                    : ""}
                </span>
              </div>
              <p className="text-slate-600 italic">&quot;{entry.reason}&quot;</p>
              {entry.fields_changed ? (
                <p className="text-xs text-slate-400 mt-1">
                  Campos: {entry.fields_changed}
                </p>
              ) : null}
            </div>
          );
        })}
      </div>
    </section>
  );
}
