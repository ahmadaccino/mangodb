import {
  activeQueryTabIdAtom,
  deriveBaseLabel,
  queryTabsAtom,
  type QueryTab,
} from "@/atoms/queriesAtom";
import {
  pushHistoryEntry,
  queryHistoryAtom,
  type HistoryEntry,
} from "@/atoms/queryHistoryAtom";
import { resultsAtom, type TabResults } from "@/atoms/resultsAtom";
import { AiQueryBar } from "@/components/AiQueryBar";
import { DynamoQueryBuilder } from "@/components/DynamoQueryBuilder";
import { MongoQueryEditor } from "@/components/MongoQueryEditor";
import { QueryHistory } from "@/components/QueryHistory";
import QueryTabs from "@/components/QueryTabs";
import { ResultsPane } from "@/components/results";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { useCollectionSchema } from "@/hooks/useCollectionSchema";
import { cn } from "@/lib/utils";
import * as flatted from "flatted";
import { useAtom } from "jotai/react";
import {
  Clock,
  Code,
  Filter,
  Hash,
  Loader2,
  MousePointerClick,
  PlayIcon,
  Sparkles,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

type ExecutionMeta = {
  durationMs: number;
  rowCount: number;
};

export function HomePage() {
  const [tabs, setTabs] = useAtom(queryTabsAtom);
  const [activeTabId] = useAtom(activeQueryTabIdAtom);
  const [results, setResults] = useAtom(resultsAtom);
  const [isQueryRunning, setQueryRunning] = useState(false);
  const [isCountRunning, setCountRunning] = useState(false);
  const [countStates, setCountStates] = useState<
    Record<string, { value?: number; error?: string }>
  >({});
  const [execMeta, setExecMeta] = useState<Record<string, ExecutionMeta>>({});
  const [dynamoEditorMode, setDynamoEditorMode] = useState<
    Record<string, "builder" | "partiql">
  >({});
  const [resultFilter, setResultFilter] = useState("");
  const [showFilter, setShowFilter] = useState(false);
  const [showAiBar, setShowAiBar] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useAtom(queryHistoryAtom);
  const autoRanRef = useRef<Set<string>>(new Set());

  const activeTab: QueryTab | undefined = tabs.find(
    (t) => t.id === activeTabId
  );
  const activeResult = activeTab ? results[activeTab.id] : undefined;
  const activeCountState = activeTab ? countStates[activeTab.id] : undefined;
  const activeMeta = activeTab ? execMeta[activeTab.id] : undefined;

  const isDynamo = activeTab?.connectionType === "dynamodb";
  const activeEditorMode =
    (activeTab && dynamoEditorMode[activeTab.id]) || "builder";
  const { schema: currentSchema } = useCollectionSchema(
    isDynamo ? undefined : activeTab
  );

  // Extract table name from DynamoDB query for the builder
  const dynamoTableName = (() => {
    if (!isDynamo || !activeTab?.query) return "";
    const match = activeTab.query.match(/FROM\s+["']?(\S+?)["']?(?:\s|$)/i);
    return match?.[1] ?? activeTab.label ?? "";
  })();

  // --- Run query ---
  const run = useCallback(async () => {
    if (!activeTab || isQueryRunning) return;
    setQueryRunning(true);
    const start = performance.now();
    try {
      let payload: unknown;

      if (activeTab.connectionType === "dynamodb") {
        const result = await window.ipcRenderer.dynamoExecuteQuery(
          activeTab.connectionUri,
          activeTab.query ?? ""
        );
        payload = result?.success
          ? flatted.parse(result.result as string)
          : (result ?? null);
      } else {
        const result = await (window as any).ipcRenderer.invoke(
          "execute-query",
          activeTab.connectionUri,
          activeTab.query ?? ""
        );
        payload = result?.success
          ? flatted.parse(result.result)
          : (result ?? null);
      }

      const durationMs = Math.round(performance.now() - start);

      setResults((prev: TabResults) => ({
        ...prev,
        [activeTab.id]: payload,
      }));

      if (Array.isArray(payload)) {
        setCountStates((prev) => ({
          ...prev,
          [activeTab.id]: { value: payload.length },
        }));
        setExecMeta((prev) => ({
          ...prev,
          [activeTab.id]: { durationMs, rowCount: payload.length },
        }));
        // Save to history
        setHistory(
          pushHistoryEntry(history, {
            id: crypto.randomUUID(),
            query: activeTab.query ?? "",
            connectionUri: activeTab.connectionUri,
            connectionType: activeTab.connectionType,
            timestamp: Date.now(),
            durationMs,
            rowCount: payload.length,
          })
        );
      }
    } catch (error) {
      setResults((prev: TabResults) => ({
        ...prev,
        [activeTab.id]: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      }));
    } finally {
      setQueryRunning(false);
      // Clear autoRun flag after execution
      if (activeTab.autoRun) {
        setTabs((prev) =>
          prev.map((t) =>
            t.id === activeTab.id ? { ...t, autoRun: false } : t
          )
        );
      }
    }
  }, [activeTab, isQueryRunning, setResults, setTabs]);

  // --- Auto-run tabs from sidebar clicks ---
  useEffect(() => {
    if (
      activeTab?.autoRun &&
      !autoRanRef.current.has(activeTab.id) &&
      !isQueryRunning
    ) {
      autoRanRef.current.add(activeTab.id);
      run();
    }
  }, [activeTab, isQueryRunning, run]);

  // --- Keyboard shortcuts: Cmd+Enter to run, Cmd+F to filter results ---
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
        e.preventDefault();
        run();
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "f") {
        // Only intercept if results exist
        if (Array.isArray(activeResult)) {
          e.preventDefault();
          setShowFilter(true);
        }
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setShowAiBar((v) => !v);
      }
      if ((e.metaKey || e.ctrlKey) && e.key === "h") {
        e.preventDefault();
        setShowHistory((v) => !v);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [run, activeResult]);

  // --- Count all (server-side) ---
  async function handleCountDocuments() {
    if (!activeTab) return;
    const tabId = activeTab.id;
    const query = activeTab.query ?? "";
    if (!query.trim()) return;

    setCountRunning(true);
    try {
      const response = await (window as any).ipcRenderer.countDocuments(
        activeTab.connectionUri,
        query
      );
      if (!response?.success) {
        throw new Error(response?.error ?? "Failed to count documents");
      }
      const payload =
        typeof response.result === "string"
          ? flatted.parse(response.result)
          : response.result;
      const nextValue =
        typeof payload === "number"
          ? payload
          : payload &&
              typeof payload === "object" &&
              "count" in (payload as Record<string, unknown>)
            ? Number((payload as { count?: number }).count)
            : undefined;
      if (typeof nextValue !== "number" || Number.isNaN(nextValue)) {
        throw new Error("Unexpected count response");
      }
      setCountStates((prev) => ({ ...prev, [tabId]: { value: nextValue } }));
    } catch (error) {
      setCountStates((prev) => ({
        ...prev,
        [tabId]: {
          value: prev[tabId]?.value,
          error: error instanceof Error ? error.message : "Unknown error",
        },
      }));
    } finally {
      setCountRunning(false);
    }
  }

  // --- Client-side filter on results ---
  const filteredResult = (() => {
    if (!resultFilter.trim() || !Array.isArray(activeResult)) {
      return activeResult;
    }
    const q = resultFilter.toLowerCase();
    return (activeResult as Record<string, unknown>[]).filter((row) =>
      Object.values(row).some((v) =>
        String(v ?? "")
          .toLowerCase()
          .includes(q)
      )
    );
  })();

  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <div className="h-screen flex flex-col">
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-2 overflow-hidden">
            <SidebarTrigger className="-ml-1 shrink-0" />
            <Separator
              orientation="vertical"
              className="mx-1 data-[orientation=vertical]:h-4 shrink-0"
            />
            <QueryTabs />
            {/* AI query bar toggle */}
            <Button
              variant="ghost"
              size="sm"
              className={cn("h-7 w-7 p-0 shrink-0", showAiBar && "bg-accent")}
              onClick={() => setShowAiBar((v) => !v)}
              title="AI Query Generator (⌘K)"
            >
              <Sparkles className="size-3.5 text-purple-500" />
            </Button>
            {/* Run button for text-based modes */}
            {(!isDynamo || activeEditorMode === "partiql") && (
              <Button
                size="sm"
                onClick={run}
                disabled={isQueryRunning || !activeTab?.query?.trim()}
                className="shrink-0 gap-1.5"
              >
                <PlayIcon
                  className={cn("size-3.5", isQueryRunning && "hidden")}
                />
                <Loader2
                  className={cn(
                    "size-3.5 animate-spin",
                    !isQueryRunning && "hidden"
                  )}
                />
                Run
                <kbd className="ml-1 hidden text-[10px] opacity-60 sm:inline">
                  ⌘↵
                </kbd>
              </Button>
            )}
            {/* DynamoDB mode toggle */}
            {isDynamo && activeTab && (
              <div className="flex items-center gap-1 rounded-md border p-0.5 shrink-0">
                <button
                  onClick={() =>
                    setDynamoEditorMode((p) => ({
                      ...p,
                      [activeTab.id]: "builder",
                    }))
                  }
                  className={cn(
                    "rounded px-2 py-1 text-xs font-medium transition-colors flex items-center gap-1",
                    activeEditorMode === "builder"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <MousePointerClick className="size-3" />
                  Builder
                </button>
                <button
                  onClick={() =>
                    setDynamoEditorMode((p) => ({
                      ...p,
                      [activeTab.id]: "partiql",
                    }))
                  }
                  className={cn(
                    "rounded px-2 py-1 text-xs font-medium transition-colors flex items-center gap-1",
                    activeEditorMode === "partiql"
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Code className="size-3" />
                  PartiQL
                </button>
              </div>
            )}
          </header>

          <ResizablePanelGroup className="flex-1" direction="vertical">
            <ResizablePanel defaultSize={30} minSize={10}>
              {/* AI Query Bar */}
              <AiQueryBar
                connectionType={activeTab?.connectionType ?? "mongodb"}
                schema={currentSchema}
                onQueryGenerated={(query) => {
                  if (!activeTab) return;
                  setTabs(
                    tabs.map((t) =>
                      t.id === activeTab.id
                        ? {
                            ...t,
                            query,
                            label: deriveBaseLabel(query, activeTab.label),
                          }
                        : t
                    )
                  );
                }}
                visible={showAiBar}
                onClose={() => setShowAiBar(false)}
              />
              {isDynamo && activeEditorMode === "builder" ? (
                <DynamoQueryBuilder
                  endpoint={activeTab?.connectionUri ?? ""}
                  tableName={dynamoTableName}
                  onResults={(payload) => {
                    if (!activeTab) return;
                    setResults((prev: TabResults) => ({
                      ...prev,
                      [activeTab.id]: payload,
                    }));
                    if (Array.isArray(payload)) {
                      setCountStates((prev) => ({
                        ...prev,
                        [activeTab.id]: { value: payload.length },
                      }));
                    }
                  }}
                />
              ) : (
                <MongoQueryEditor
                  tab={activeTab}
                  value={activeTab?.query ?? ""}
                  onChange={(value) => {
                    if (!activeTab) return;
                    const nextQuery = value ?? "";
                    const nextLabel = deriveBaseLabel(
                      nextQuery,
                      activeTab.label
                    );
                    setTabs(
                      tabs.map((t) =>
                        t.id === activeTab.id
                          ? { ...t, query: nextQuery, label: nextLabel }
                          : t
                      )
                    );
                  }}
                  readOnly={isQueryRunning}
                />
              )}
            </ResizablePanel>
            <ResizableHandle withHandle />
            <ResizablePanel defaultSize={70} minSize={20}>
              <div className="flex h-full flex-col">
                {/* Results filter bar (toggle with Cmd+F or filter icon) */}
                {showFilter && (
                  <div className="flex items-center gap-2 border-b px-3 py-1.5">
                    <Filter className="size-3.5 text-muted-foreground" />
                    <Input
                      value={resultFilter}
                      onChange={(e) => setResultFilter(e.target.value)}
                      placeholder="Filter results..."
                      className="h-7 text-xs border-none shadow-none focus-visible:ring-0"
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === "Escape") {
                          setShowFilter(false);
                          setResultFilter("");
                        }
                      }}
                    />
                    {resultFilter && Array.isArray(activeResult) && (
                      <span className="text-[10px] text-muted-foreground whitespace-nowrap">
                        {(filteredResult as unknown[]).length} /{" "}
                        {activeResult.length}
                      </span>
                    )}
                  </div>
                )}
                <div className="flex-1 overflow-hidden">
                  <ResultsPane
                    tabId={activeTab?.id ?? ""}
                    result={filteredResult}
                  />
                </div>
                {/* Status bar */}
                <div className="flex items-center gap-3 border-t bg-muted/30 px-3 py-1 text-xs shrink-0">
                  {activeMeta && (
                    <span className="text-green-600 dark:text-green-500 font-medium">
                      ✓ {activeMeta.rowCount} row
                      {activeMeta.rowCount !== 1 && "s"} in{" "}
                      {activeMeta.durationMs}ms
                    </span>
                  )}
                  {typeof activeCountState?.value === "number" &&
                    activeMeta &&
                    activeCountState.value !== activeMeta.rowCount && (
                      <span className="text-muted-foreground">
                        · {activeCountState.value.toLocaleString()} total
                      </span>
                    )}
                  {activeCountState?.error && (
                    <span className="text-destructive">
                      {activeCountState.error}
                    </span>
                  )}
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn("h-6 w-6 p-0", showFilter && "bg-accent")}
                      onClick={() => {
                        setShowFilter(!showFilter);
                        if (showFilter) setResultFilter("");
                      }}
                      title="Filter results (⌘F)"
                    >
                      <Filter className="size-3" />
                    </Button>
                    {!isDynamo && (
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-6 gap-1 px-2 text-xs"
                        onClick={handleCountDocuments}
                        disabled={
                          isCountRunning ||
                          isQueryRunning ||
                          !activeTab?.query?.trim()
                        }
                      >
                        <Hash
                          className={cn("h-3 w-3", isCountRunning && "hidden")}
                        />
                        <Loader2
                          className={cn(
                            "h-3 w-3 animate-spin",
                            !isCountRunning && "hidden"
                          )}
                        />
                        Count All
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      className={cn("h-6 w-6 p-0", showHistory && "bg-accent")}
                      onClick={() => setShowHistory(!showHistory)}
                      title="Query history (⌘H)"
                    >
                      <Clock className="size-3" />
                    </Button>
                  </div>
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
        <QueryHistory
          open={showHistory}
          onOpenChange={setShowHistory}
          onSelect={(entry: HistoryEntry) => {
            if (!activeTab) return;
            setTabs(
              tabs.map((t) =>
                t.id === activeTab.id ? { ...t, query: entry.query } : t
              )
            );
          }}
        />
      </SidebarInset>
    </>
  );
}
