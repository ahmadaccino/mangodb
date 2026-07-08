"use client";

import { ChevronDown, Info, TableIcon, Zap } from "lucide-react";

import {
  mongoConnectionsAtom,
  mongoConnectionToCollectionsAtom,
  type MongoConnection,
} from "@/atoms/mongoConnectionsAtom";
import {
  activeQueryTabIdAtom,
  deriveBaseLabel,
  queryTabsAtom,
  type QueryTab,
} from "@/atoms/queriesAtom";
import { CollectionInspector } from "@/components/CollectionInspector";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
} from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";
import { useAtom } from "jotai/react";
import { useEffect, useMemo, useState } from "react";
import {
  useConnectionHealth,
  type HealthStatus,
} from "@/hooks/useConnectionHealth";

function HealthDot({
  status,
  latencyMs,
}: {
  status: HealthStatus;
  latencyMs: number | null;
}) {
  return (
    <span className="inline-flex items-center gap-1">
      <span
        className={cn(
          "size-2 rounded-full shrink-0",
          status === "connected" && "bg-green-500",
          status === "error" && "bg-red-500",
          status === "checking" && "bg-amber-500 animate-pulse",
          status === "unknown" && "bg-gray-500"
        )}
      />
      {status === "connected" && latencyMs !== null && (
        <span className="text-[10px] text-muted-foreground">{latencyMs}ms</span>
      )}
    </span>
  );
}

export function ConnectionsNav() {
  const [connections] = useAtom(mongoConnectionsAtom);
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Connections</SidebarGroupLabel>
      <SidebarMenu>
        {connections.map((c) =>
          (c.type ?? "mongodb") === "dynamodb" ? (
            <DynamoConnectionItem key={c.id} connection={c} />
          ) : (
            <MongoConnectionItem key={c.id} connection={c} />
          )
        )}
      </SidebarMenu>
    </SidebarGroup>
  );
}

function MongoConnectionItem({ connection }: { connection: MongoConnection }) {
  const [tabs, setTabs] = useAtom(queryTabsAtom);
  const [, setActiveTabId] = useAtom(activeQueryTabIdAtom);
  const [collectionsMap, setCollectionsMap] = useAtom(
    mongoConnectionToCollectionsAtom
  );
  const [isOpen, setIsOpen] = useState(false);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const { status, latencyMs } = useConnectionHealth(connection);

  const collections = useMemo(() => {
    const cols = collectionsMap[connection.id] ?? [];
    return [...cols].sort((a, b) => a.localeCompare(b));
  }, [collectionsMap, connection.id]);

  useEffect(() => {
    const fetchTables = async () => {
      try {
        const result = await (window as any).ipcRenderer.listCollections(
          connection.uri
        );
        if (result.success && result.collections) {
          setCollectionsMap((prev) => ({
            ...prev,
            [connection.id]: result.collections as string[],
          }));
        }
      } catch (error) {
        console.error("Error fetching collections:", error);
      }
    };
    if (connection.uri && status === "connected") fetchTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.uri, status]);

  const handleClick = (table: string) => {
    const query = `db.getCollection("${table}").find({})`;
    const newTab: QueryTab = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: deriveBaseLabel(query, table || `Query ${tabs.length + 1}`),
      query,
      connectionUri: connection.uri,
      connectionType: "mongodb",
      autoRun: true,
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  return (
    <>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton className="justify-between">
              <TableIcon className="size-4" />
              <span className="flex items-center gap-1.5">
                <HealthDot status={status} latencyMs={latencyMs} />
                {connection.name} ({collections.length})
              </span>
              {collections.length > 0 && (
                <ChevronDown className={cn("size-4", isOpen && "rotate-180")} />
              )}
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {collections.map((table) => (
                <SidebarMenuSubItem key={table}>
                  <SidebarMenuSubButton
                    onClick={() => handleClick(table)}
                    className="cursor-pointer group/item"
                  >
                    <span className="flex-1 truncate">{table}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspecting(table);
                      }}
                      className="opacity-0 group-hover/item:opacity-100 p-0.5 rounded hover:bg-accent shrink-0"
                      title="Inspect schema"
                    >
                      <Info className="size-3 text-muted-foreground" />
                    </button>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
              {collections.length === 0 && (
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton className="opacity-60">
                    No collections
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              )}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
      <CollectionInspector
        open={!!inspecting}
        onOpenChange={(open) => !open && setInspecting(null)}
        connectionUri={connection.uri}
        collectionName={inspecting ?? ""}
        connectionType="mongodb"
      />
    </>
  );
}

function DynamoConnectionItem({ connection }: { connection: MongoConnection }) {
  const [tabs, setTabs] = useAtom(queryTabsAtom);
  const [, setActiveTabId] = useAtom(activeQueryTabIdAtom);
  const [collectionsMap, setCollectionsMap] = useAtom(
    mongoConnectionToCollectionsAtom
  );
  const [isOpen, setIsOpen] = useState(false);
  const [inspecting, setInspecting] = useState<string | null>(null);
  const { status, latencyMs } = useConnectionHealth(connection);

  const tables = useMemo(() => {
    const t = collectionsMap[connection.id] ?? [];
    return [...t].sort((a, b) => a.localeCompare(b));
  }, [collectionsMap, connection.id]);

  useEffect(() => {
    const fetchTables = async () => {
      try {
        const result = await window.ipcRenderer.dynamoListTables(
          connection.uri
        );
        if (result.success && result.tables) {
          setCollectionsMap((prev) => ({
            ...prev,
            [connection.id]: result.tables!,
          }));
        }
      } catch (error) {
        console.error("Error fetching DynamoDB tables:", error);
      }
    };
    if (connection.uri && status === "connected") fetchTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.uri, status]);

  const handleClick = (table: string) => {
    const query = `SELECT * FROM "${table}"`;
    const newTab: QueryTab = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: table || `Query ${tabs.length + 1}`,
      query,
      connectionUri: connection.uri,
      connectionType: "dynamodb",
      autoRun: true,
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  return (
    <>
      <Collapsible open={isOpen} onOpenChange={setIsOpen}>
        <SidebarMenuItem>
          <CollapsibleTrigger asChild>
            <SidebarMenuButton className="justify-between">
              <Zap className="size-4" />
              <span className="flex items-center gap-1.5">
                <HealthDot status={status} latencyMs={latencyMs} />
                {connection.name} ({tables.length})
              </span>
              {tables.length > 0 && (
                <ChevronDown className={cn("size-4", isOpen && "rotate-180")} />
              )}
            </SidebarMenuButton>
          </CollapsibleTrigger>
          <CollapsibleContent>
            <SidebarMenuSub>
              {tables.map((table) => (
                <SidebarMenuSubItem key={table}>
                  <SidebarMenuSubButton
                    onClick={() => handleClick(table)}
                    className="cursor-pointer group/item"
                  >
                    <span className="flex-1 truncate">{table}</span>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setInspecting(table);
                      }}
                      className="opacity-0 group-hover/item:opacity-100 p-0.5 rounded hover:bg-accent shrink-0"
                      title="Inspect schema"
                    >
                      <Info className="size-3 text-muted-foreground" />
                    </button>
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              ))}
              {tables.length === 0 && (
                <SidebarMenuSubItem>
                  <SidebarMenuSubButton className="opacity-60">
                    No tables
                  </SidebarMenuSubButton>
                </SidebarMenuSubItem>
              )}
            </SidebarMenuSub>
          </CollapsibleContent>
        </SidebarMenuItem>
      </Collapsible>
      <CollectionInspector
        open={!!inspecting}
        onOpenChange={(open) => !open && setInspecting(null)}
        connectionUri={connection.uri}
        collectionName={inspecting ?? ""}
        connectionType="dynamodb"
      />
    </>
  );
}
