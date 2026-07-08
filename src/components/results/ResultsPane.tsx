import { resultViewStateAtom, type ViewMode } from "@/atoms/resultViewAtom";
import { ExportButton } from "@/components/ExportButton";
import { Button } from "@/components/ui/button";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import JsonView from "@uiw/react-json-view";
import { vscodeTheme } from "@uiw/react-json-view/vscode";
import { useAtom } from "jotai/react";
import { ArrowLeft, ArrowRight, Braces, Network, Table2 } from "lucide-react";
import { ResultsTableView } from "./ResultsTableView";
import { ResultsTreeView } from "./ResultsTreeView";

interface ResultsPaneProps {
  tabId: string;
  result: unknown;
}

export function ResultsPane({ tabId, result }: ResultsPaneProps) {
  const [viewState, setViewState] = useAtom(resultViewStateAtom);

  // Handle empty tabId (no active tab)
  if (!tabId) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        No query tab selected
      </div>
    );
  }

  const tabState = viewState[tabId] ?? {
    mode: "table" as ViewMode,
    tablePath: [],
    historyIndex: -1,
  };

  const { mode, tablePath, historyIndex } = tabState;

  const setMode = (newMode: ViewMode) => {
    setViewState((prev) => ({
      ...prev,
      [tabId]: { ...tabState, mode: newMode },
    }));
  };

  const enterPath = (...keys: string[]) => {
    // Truncate forward history, then push new path segments
    const newPath = [...tablePath.slice(0, historyIndex + 1), ...keys];
    setViewState((prev) => ({
      ...prev,
      [tabId]: {
        ...tabState,
        tablePath: newPath,
        historyIndex: newPath.length - 1,
      },
    }));
  };

  const goBack = () => {
    if (historyIndex >= 0) {
      setViewState((prev) => ({
        ...prev,
        [tabId]: { ...tabState, historyIndex: historyIndex - 1 },
      }));
    }
  };

  const goForward = () => {
    if (historyIndex < tablePath.length - 1) {
      setViewState((prev) => ({
        ...prev,
        [tabId]: { ...tabState, historyIndex: historyIndex + 1 },
      }));
    }
  };

  const goToRoot = () => {
    setViewState((prev) => ({
      ...prev,
      [tabId]: { ...tabState, historyIndex: -1 },
    }));
  };

  const canGoBack = historyIndex > -1;
  const canGoForward = historyIndex < tablePath.length - 1;

  // Get the current data slice based on history index
  const getCurrentData = () => {
    if (!result || historyIndex < 0) return result;
    let data: unknown = result;
    for (let i = 0; i <= historyIndex; i++) {
      const key = tablePath[i];
      if (data && typeof data === "object") {
        if (Array.isArray(data)) {
          const idx = parseInt(key, 10);
          data = data[idx];
        } else {
          data = (data as Record<string, unknown>)[key];
        }
      } else {
        return result;
      }
    }
    return data;
  };

  // Build breadcrumb path
  const getBreadcrumb = () => {
    if (historyIndex < 0) return ["root"];
    return ["root", ...tablePath.slice(0, historyIndex + 1)];
  };

  if (result === undefined) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground">
        Run a query in this tab to see the results
      </div>
    );
  }

  // Handle error results
  if (
    result &&
    typeof result === "object" &&
    "error" in result &&
    !Array.isArray(result)
  ) {
    return (
      <div className="flex h-full items-center justify-center text-destructive">
        Error: {String((result as { error: unknown }).error)}
      </div>
    );
  }

  const currentData = getCurrentData();

  return (
    <div className="flex h-full flex-col">
      {/* Toolbar */}
      <div className="flex items-center gap-2 border-b px-2 py-1">
        <ToggleGroup
          type="single"
          value={mode}
          onValueChange={(value) => value && setMode(value as ViewMode)}
          size="sm"
          variant="outline"
        >
          <ToggleGroupItem value="table" aria-label="Table view">
            <Table2 className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="json" aria-label="JSON view">
            <Braces className="h-4 w-4" />
          </ToggleGroupItem>
          <ToggleGroupItem value="tree" aria-label="Tree view">
            <Network className="h-4 w-4" />
          </ToggleGroupItem>
        </ToggleGroup>

        {mode === "table" && (
          <>
            <div className="h-4 w-px bg-border" />
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={goBack}
              disabled={!canGoBack}
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon"
              className="h-7 w-7"
              onClick={goForward}
              disabled={!canGoForward}
            >
              <ArrowRight className="h-4 w-4" />
            </Button>
            <div className="h-4 w-px bg-border" />
            <nav className="flex items-center gap-1 text-sm text-muted-foreground">
              {getBreadcrumb().map((segment, idx) => (
                <span key={idx} className="flex items-center gap-1">
                  {idx > 0 && <span>›</span>}
                  <button
                    onClick={() => {
                      if (idx === 0) {
                        goToRoot();
                      } else {
                        setViewState((prev) => ({
                          ...prev,
                          [tabId]: { ...tabState, historyIndex: idx - 1 },
                        }));
                      }
                    }}
                    className="hover:text-foreground hover:underline"
                  >
                    {segment}
                  </button>
                </span>
              ))}
            </nav>
          </>
        )}

        {/* Export button (right-aligned) */}
        <div className="ml-auto">
          <ExportButton data={result} />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto">
        {mode === "json" && (
          <JsonView value={result as object} style={vscodeTheme} />
        )}
        {mode === "table" && (
          <ResultsTableView data={currentData} onDrillDown={enterPath} />
        )}
        {mode === "tree" && <ResultsTreeView data={result} />}
      </div>
    </div>
  );
}
