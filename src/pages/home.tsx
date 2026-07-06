import {
  activeQueryTabIdAtom,
  deriveBaseLabel,
  queryTabsAtom,
  type QueryTab,
} from "@/atoms/queriesAtom";
import { resultsAtom, type TabResults } from "@/atoms/resultsAtom";
import { DynamoQueryBuilder } from "@/components/DynamoQueryBuilder";
import { MongoQueryEditor } from "@/components/MongoQueryEditor";
import QueryTabs from "@/components/QueryTabs";
import { ResultsPane } from "@/components/results";
import { AppSidebar } from "@/components/sidebar/app-sidebar";
import { Button } from "@/components/ui/button";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { Separator } from "@/components/ui/separator";
import { SidebarInset, SidebarTrigger } from "@/components/ui/sidebar";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import * as flatted from "flatted";
import { useAtom } from "jotai/react";
import { Code, Hash, Loader2, MousePointerClick, PlayIcon } from "lucide-react";
import { useState } from "react";

type CountState = {
  value?: number;
  error?: string;
};

export function HomePage() {
  const [tabs, setTabs] = useAtom(queryTabsAtom);
  const [activeTabId] = useAtom(activeQueryTabIdAtom);
  const [results, setResults] = useAtom(resultsAtom);
  const [isQueryRunning, setQueryRunning] = useState(false);
  const [countStates, setCountStates] = useState<Record<string, CountState>>(
    {}
  );
  const [isCountRunning, setCountRunning] = useState(false);
  const [dynamoEditorMode, setDynamoEditorMode] = useState<
    Record<string, "builder" | "partiql">
  >({});

  const activeTab: QueryTab | undefined = tabs.find(
    (t) => t.id === activeTabId
  );

  // Tabs initialization is handled inside QueryTabs component now

  const activeResult = activeTab ? results[activeTab.id] : undefined;
  const activeCountState = activeTab ? countStates[activeTab.id] : undefined;
  const rowsCount = activeCountState?.value;
  const countError = activeCountState?.error;

  async function run() {
    if (!activeTab) return;
    setQueryRunning(true);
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

      setResults((prev: TabResults) => ({
        ...prev,
        [activeTab.id]: payload,
      }));
    } catch (error) {
      console.error("Error during query execution:", error);
      setResults((prev: TabResults) => ({
        ...prev,
        [activeTab.id]: {
          error: error instanceof Error ? error.message : "Unknown error",
        },
      }));
    } finally {
      setQueryRunning(false);
    }
  }

  async function handleCountDocuments() {
    if (!activeTab) return;
    const tabId = activeTab.id;
    const query = activeTab.query ?? "";
    if (!query.trim()) return;

    setCountRunning(true);
    setCountStates((prev) => ({
      ...prev,
      [tabId]: { value: prev[tabId]?.value },
    }));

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

      setCountStates((prev) => ({
        ...prev,
        [tabId]: { value: nextValue },
      }));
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

  const isDynamo = activeTab?.connectionType === "dynamodb";
  const activeEditorMode =
    (activeTab && dynamoEditorMode[activeTab.id]) || "builder";

  // Extract table name from DynamoDB query for the builder
  const dynamoTableName = (() => {
    if (!isDynamo || !activeTab?.query) return "";
    const match = activeTab.query.match(/FROM\s+["']?(\S+?)["']?(?:\s|$)/i);
    return match?.[1] ?? activeTab.label ?? "";
  })();

  // Collections are now managed per connection nav item; no fetching here

  return (
    <>
      <AppSidebar />
      <SidebarInset>
        <div className="h-screen">
          <header className="flex h-16 items-center gap-2">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator
                orientation="vertical"
                className="mr-2 data-[orientation=vertical]:h-4"
              />
            </div>
            <QueryTabs />
            {/* Only show Run button for PartiQL/Mongo mode */}
            {(!isDynamo || activeEditorMode === "partiql") && (
              <Button
                onClick={run}
                disabled={isQueryRunning || activeTab?.query === ""}
              >
                <PlayIcon className={cn(isQueryRunning && "hidden")} />
                <Loader2
                  className={cn("animate-spin", !isQueryRunning && "hidden")}
                />
                Run
              </Button>
            )}
            {/* DynamoDB mode toggle */}
            {isDynamo && activeTab && (
              <div className="flex items-center gap-1 rounded-md border p-0.5">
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
            {isQueryRunning && (
              <span className="ml-2 text-sm text-gray-500">Running...</span>
            )}
          </header>
          <ResizablePanelGroup className="flex-1 h-full" direction="vertical">
            <ResizablePanel>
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
            <ResizablePanel>
              <div className="flex h-full flex-col">
                <div className="flex-1 overflow-hidden">
                  <ResultsPane
                    tabId={activeTab?.id ?? ""}
                    result={activeResult}
                  />
                </div>
                <div className="border-t bg-background">
                  <Tabs defaultValue="count" className="flex flex-col">
                    <TabsList className="h-9 justify-start gap-2 border-b bg-transparent px-2">
                      <TabsTrigger value="count" className="px-2 py-1 text-xs">
                        Count
                      </TabsTrigger>
                    </TabsList>
                    <TabsContent
                      value="count"
                      className="flex flex-col gap-4 p-4 focus-visible:outline-none"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm text-muted-foreground">
                          Count documents for this query and inspect the total
                          rows below.
                        </p>
                        <Button
                          variant="secondary"
                          onClick={handleCountDocuments}
                          disabled={
                            isCountRunning ||
                            isQueryRunning ||
                            !activeTab ||
                            !activeTab.query?.trim()
                          }
                        >
                          <Hash
                            className={cn(
                              "h-4 w-4",
                              isCountRunning && "hidden"
                            )}
                          />
                          <Loader2
                            className={cn(
                              "h-4 w-4 animate-spin",
                              !isCountRunning && "hidden"
                            )}
                          />
                          Count Documents
                        </Button>
                      </div>
                      <div className="rounded-md border bg-card p-4">
                        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                          Rows
                        </p>
                        <p className="text-2xl font-semibold">
                          {typeof rowsCount === "number"
                            ? rowsCount.toLocaleString()
                            : "—"}
                        </p>
                        {countError ? (
                          <p className="mt-2 text-sm text-destructive">
                            {countError}
                          </p>
                        ) : (
                          typeof rowsCount !== "number" && (
                            <p className="mt-2 text-sm text-muted-foreground">
                              Run a count to surface how many documents match
                              the current query.
                            </p>
                          )
                        )}
                      </div>
                    </TabsContent>
                  </Tabs>
                </div>
              </div>
            </ResizablePanel>
          </ResizablePanelGroup>
        </div>
      </SidebarInset>
    </>
  );
}
