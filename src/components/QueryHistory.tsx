import {
  queryHistoryAtom,
  type HistoryEntry,
} from "@/atoms/queryHistoryAtom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import { useAtom } from "jotai/react";
import { Clock, Play, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";

function relativeTime(timestamp: number): string {
  const diff = Date.now() - timestamp;
  const seconds = Math.floor(diff / 1000);
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return new Date(timestamp).toLocaleDateString();
}

interface QueryHistoryProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (entry: HistoryEntry) => void;
}

export function QueryHistory({
  open,
  onOpenChange,
  onSelect,
}: QueryHistoryProps) {
  const [history, setHistory] = useAtom(queryHistoryAtom);
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    if (!search.trim()) return history;
    const q = search.toLowerCase();
    return history.filter((e) => e.query.toLowerCase().includes(q));
  }, [history, search]);

  function removeEntry(id: string) {
    setHistory(history.filter((e) => e.id !== id));
  }

  function clearAll() {
    setHistory([]);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-[400px] sm:w-[540px] flex flex-col p-0">
        <SheetHeader className="px-4 pt-4 pb-2">
          <SheetTitle className="flex items-center gap-2">
            <Clock className="size-4" />
            Query History
          </SheetTitle>
          <SheetDescription>
            {history.length} saved{" "}
            {history.length === 1 ? "query" : "queries"}
          </SheetDescription>
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search history..."
            className="h-8 text-xs mt-2"
          />
        </SheetHeader>

        <div className="flex-1 overflow-y-auto px-2">
          {filtered.length === 0 && (
            <p className="text-center text-sm text-muted-foreground py-8">
              {history.length === 0
                ? "No queries yet. Run a query to start building history."
                : "No matches found."}
            </p>
          )}
          <div className="space-y-1 py-1">
            {filtered.map((entry) => (
              <div
                key={entry.id}
                className="group relative rounded-md border px-3 py-2 hover:bg-accent/50 cursor-pointer transition-colors"
                onClick={() => {
                  onSelect(entry);
                  onOpenChange(false);
                }}
              >
                <div className="flex items-start justify-between gap-2">
                  <code className="text-xs font-mono text-foreground line-clamp-2 flex-1">
                    {entry.query.slice(0, 120)}
                    {entry.query.length > 120 && "…"}
                  </code>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="h-6 w-6 p-0 opacity-0 group-hover:opacity-100 shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeEntry(entry.id);
                    }}
                  >
                    <Trash2 className="size-3 text-destructive" />
                  </Button>
                </div>
                <div className="flex items-center gap-3 mt-1.5 text-[11px] text-muted-foreground">
                  <span className="flex items-center gap-1">
                    <Play className="size-2.5" />
                    {entry.rowCount} row{entry.rowCount !== 1 && "s"}
                  </span>
                  <span>{entry.durationMs}ms</span>
                  <span
                    className={cn(
                      "uppercase text-[10px] tracking-wider",
                      entry.connectionType === "dynamodb"
                        ? "text-yellow-500"
                        : "text-green-500"
                    )}
                  >
                    {entry.connectionType ?? "mongodb"}
                  </span>
                  <span className="ml-auto">{relativeTime(entry.timestamp)}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {history.length > 0 && (
          <SheetFooter className="px-4 py-3 border-t">
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-destructive hover:text-destructive"
              onClick={clearAll}
            >
              <Trash2 className="size-3 mr-1.5" />
              Clear All
            </Button>
          </SheetFooter>
        )}
      </SheetContent>
    </Sheet>
  );
}
