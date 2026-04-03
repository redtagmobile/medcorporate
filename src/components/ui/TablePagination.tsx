import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type TablePaginationProps = {
  total?: number;
  hasMore?: boolean;
  pageSize: number;
  currentPage: number;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
};

/**
 * Suporta dois modos:
 * - Client-side: passar `total` (número) → mostra páginas numeradas
 * - Server-side: passar `hasMore` (boolean) → mostra só prev/next sem total
 */
export default function TablePagination({
  total,
  hasMore,
  pageSize,
  currentPage,
  onPageChange,
  onPageSizeChange,
}: TablePaginationProps) {
  const totalPages =
    total !== undefined ? Math.ceil(total / pageSize) : null;
  const isNextDisabled =
    totalPages !== null ? currentPage >= totalPages : !hasMore;

  const pages = totalPages
    ? Array.from({ length: totalPages }, (_, i) => i + 1)
        .filter(
          (p) =>
            p === 1 || p === totalPages || Math.abs(p - currentPage) <= 1
        )
        .reduce<(number | "...")[]>((acc, p, idx, arr) => {
          if (idx > 0 && p - arr[idx - 1] > 1) acc.push("...");
          acc.push(p);
          return acc;
        }, [])
    : null;

  return (
    <div className="flex items-center justify-between px-4 py-3 border-t border-slate-100">
      <div className="flex items-center gap-2">
        <span className="text-xs text-slate-500">Linhas por página:</span>
        <Select
          value={String(pageSize)}
          onValueChange={(v) => {
            onPageSizeChange(Number(v));
            onPageChange(1);
          }}
        >
          <SelectTrigger className="h-7 w-16 text-xs">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {[5, 10, 20, 50, 100].map((n) => (
              <SelectItem key={n} value={String(n)} className="text-xs">
                {n}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {total !== undefined ? (
          <span className="text-xs text-slate-400">{total} total</span>
        ) : (
          <span className="text-xs text-slate-400">Página {currentPage}</span>
        )}
      </div>
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="sm"
          className="w-8 h-8 p-0"
          onClick={() => onPageChange(Math.max(1, currentPage - 1))}
          disabled={currentPage === 1}
        >
          <ChevronLeft className="w-4 h-4" />
        </Button>
        {pages ? (
          pages.map((p, idx) =>
            p === "..." ? (
              <span key={`d${idx}`} className="px-1 text-slate-400 text-xs">
                ...
              </span>
            ) : (
              <Button
                key={p}
                size="sm"
                variant={currentPage === p ? "default" : "outline"}
                className={`w-8 h-8 p-0 text-xs ${currentPage === p ? "bg-[#007066] border-[#007066] hover:bg-[#005a52]" : ""}`}
                onClick={() => onPageChange(p)}
              >
                {p}
              </Button>
            )
          )
        ) : (
          <span className="text-xs font-medium text-slate-700 px-2">
            {currentPage}
          </span>
        )}
        <Button
          variant="outline"
          size="sm"
          className="w-8 h-8 p-0"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={isNextDisabled}
        >
          <ChevronRight className="w-4 h-4" />
        </Button>
      </div>
    </div>
  );
}
