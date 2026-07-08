import { mongoConnectionsAtom } from "@/atoms/mongoConnectionsAtom";
import {
  activeQueryTabIdAtom,
  deriveBaseLabel,
  getDisplayLabel,
  queryTabsAtom,
  type QueryTab,
} from "@/atoms/queriesAtom";
import { Button } from "@/components/ui/button";
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuSeparator,
  ContextMenuTrigger,
} from "@/components/ui/context-menu";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useAtom } from "jotai/react";
import { Plus, X } from "lucide-react";
import { useEffect } from "react";
import useLocalStorageState from "use-local-storage-state";

function generateTabId() {
  return `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

export default function QueryTabs() {
  const [tabs, setTabs] = useAtom(queryTabsAtom);
  const [activeTabId, setActiveTabId] = useAtom(activeQueryTabIdAtom);
  const [connections] = useAtom(mongoConnectionsAtom);

  const [lastConnectionUri] = useLocalStorageState("connection-uri", {
    defaultValue:
      (import.meta as any).env.DEFAULT_CONNECTION_URI ??
      "mongodb://localhost:27017/test_db",
  });

  const activeIndex = tabs.findIndex((t) => t.id === activeTabId);
  const activeTab: QueryTab | undefined =
    activeIndex >= 0 ? tabs[activeIndex] : undefined;

  function createNewTab(baseUri: string): QueryTab {
    const fallbackLabel = `Query ${tabs.length + 1}`;
    return {
      id: generateTabId(),
      label: deriveBaseLabel("", fallbackLabel),
      query: "",
      connectionUri: baseUri,
    };
  }

  function ensureAtLeastOneTab(next?: QueryTab[]) {
    const list = next ?? tabs;
    if (list.length === 0) {
      const base =
        activeTab?.connectionUri ?? connections[0]?.uri ?? lastConnectionUri;
      const nt = createNewTab(base);
      setTabs([nt]);
      setActiveTabId(nt.id);
      return true;
    }
    return false;
  }

  useEffect(() => {
    if (ensureAtLeastOneTab()) return;
    if (!activeTabId && tabs.length > 0) {
      setActiveTabId(tabs[0].id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function activateRelativeTab(direction: 1 | -1) {
    if (!tabs.length) return;
    const currentIdx = tabs.findIndex((t) => t.id === activeTabId);
    const safeIdx = currentIdx === -1 ? 0 : currentIdx;
    const nextIdx = (safeIdx + direction + tabs.length) % tabs.length;
    setActiveTabId(tabs[nextIdx].id);
  }

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const isMod = e.metaKey || e.ctrlKey;
      const isCtrlOnly = e.ctrlKey && !e.metaKey;
      if (isMod) {
        if (e.key.toLowerCase() === "w") {
          e.preventDefault();
          if (activeTab) closeTab(activeTab.id);
          return;
        }
        if (e.key.toLowerCase() === "t") {
          e.preventDefault();
          newTab();
          return;
        }
      }
      if (isCtrlOnly && e.key === "Tab") {
        e.preventDefault();
        activateRelativeTab(e.shiftKey ? -1 : 1);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tabs, activeTabId, lastConnectionUri]);

  function newTab() {
    const baseUri =
      activeTab?.connectionUri ?? connections[0]?.uri ?? lastConnectionUri;
    const nt = createNewTab(baseUri);
    const next = [...tabs, nt];
    setTabs(next);
    setActiveTabId(nt.id);
  }

  function closeTab(id: string) {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const next = tabs.filter((t) => t.id !== id);
    if (next.length === 0) {
      const base =
        activeTab?.connectionUri ?? connections[0]?.uri ?? lastConnectionUri;
      const nt = createNewTab(base);
      setTabs([nt]);
      setActiveTabId(nt.id);
      return;
    }
    setTabs(next);
    // pick neighbor: prefer same index, else previous
    const nextIdx = Math.min(idx, next.length - 1);
    setActiveTabId(next[nextIdx].id);
  }

  function closeOthers(id: string) {
    const keep = tabs.find((t) => t.id === id);
    if (!keep) return;
    setTabs([keep]);
    setActiveTabId(id);
  }

  function closeToRight(id: string) {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const next = tabs.slice(0, idx + 1);
    setTabs(next);
    setActiveTabId(id);
  }

  function closeToLeft(id: string) {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const next = tabs.slice(idx);
    setTabs(next);
    setActiveTabId(id);
  }

  function closeAll() {
    const base =
      activeTab?.connectionUri ?? connections[0]?.uri ?? lastConnectionUri;
    const nt = createNewTab(base);
    setTabs([nt]);
    setActiveTabId(nt.id);
  }

  function duplicateTab(id: string) {
    const idx = tabs.findIndex((t) => t.id === id);
    if (idx === -1) return;
    const target = tabs[idx];
    const clone: QueryTab = {
      ...target,
      id: generateTabId(),
      label: target.label,
    };
    const next = [...tabs];
    next.splice(idx + 1, 0, clone);
    setTabs(next);
    setActiveTabId(clone.id);
  }

  return (
    <div className="flex items-center gap-2 min-w-0 flex-1 overflow-x-auto hide-scrollbar">
      <Tabs
        value={activeTabId ?? undefined}
        onValueChange={(v) => setActiveTabId(v)}
        className="flex items-center gap-2"
      >
        <TabsList>
          {tabs.map((t) => {
            const isActive = t.id === activeTabId;
            const conn = connections.find((c) => c.uri === t.connectionUri);
            return (
              <ContextMenu key={t.id}>
                <ContextMenuTrigger asChild>
                  <TabsTrigger
                    value={t.id}
                    className={cn(
                      "group relative px-3 py-1 pr-1 text-sm transition-all border",
                      isActive
                        ? "bg-slate-100 dark:bg-slate-800 text-gray-900 dark:text-white border-border shadow-md font-semibold"
                        : "border-transparent text-muted-foreground hover:text-foreground"
                    )}
                  >
                    {conn && connections.length > 1 && (
                      <span className="mr-1.5 text-[10px] uppercase tracking-wider text-muted-foreground/70 font-normal">
                        {conn.name}
                      </span>
                    )}
                    <span className="max-w-[160px] truncate">
                      {getDisplayLabel(t, tabs)}
                    </span>
                    <button
                      aria-label="Close tab"
                      className={cn(
                        "ml-2 rounded p-0.5 text-muted-foreground/80 hover:bg-muted hover:text-foreground",
                        isActive
                          ? "opacity-100"
                          : "opacity-0 group-hover:opacity-100"
                      )}
                      onClick={(e) => {
                        e.stopPropagation();
                        closeTab(t.id);
                      }}
                    >
                      <X className="size-3.5" />
                    </button>
                  </TabsTrigger>
                </ContextMenuTrigger>
                <ContextMenuContent>
                  <ContextMenuItem onClick={() => duplicateTab(t.id)}>
                    Duplicate
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => closeTab(t.id)}>
                    Close
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => closeOthers(t.id)}>
                    Close Others
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => closeToRight(t.id)}>
                    Close to the Right
                  </ContextMenuItem>
                  <ContextMenuItem onClick={() => closeToLeft(t.id)}>
                    Close to the Left
                  </ContextMenuItem>
                  <ContextMenuSeparator />
                  <ContextMenuItem onClick={() => closeAll()}>
                    Close All
                  </ContextMenuItem>
                </ContextMenuContent>
              </ContextMenu>
            );
          })}
        </TabsList>
      </Tabs>
      <Button variant="secondary" size="icon" onClick={newTab}>
        <Plus />
      </Button>
    </div>
  );
}
