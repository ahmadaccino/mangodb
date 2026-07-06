"use client";

import { ChevronDown, TableIcon, type LucideIcon, Zap } from "lucide-react";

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

export function NavMain({
  items,
}: {
  items: {
    title: string;
    url: string;
    icon: LucideIcon;
    isActive?: boolean;
    items?: {
      title: string;
      url: string;
    }[];
  }[];
}) {
  if (items.length === 0) return null;
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Platform</SidebarGroupLabel>
      <SidebarMenu>
        {items.map((item) => (
          <SidebarMenuItem key={item.title}>
            <SidebarMenuButton tooltip={item.title}>
              <item.icon />
              <span>{item.title}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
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
    if (connection.uri) fetchTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.uri]);

  const handleClick = (table: string) => {
    const query = `db.getCollection("${table}").find({})`;
    const newTab: QueryTab = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: deriveBaseLabel(query, table || `Query ${tabs.length + 1}`),
      query,
      connectionUri: connection.uri,
      connectionType: "mongodb",
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton className="justify-between">
            <TableIcon className="size-4" />
            <span>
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
                  className="cursor-pointer"
                >
                  {table}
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
  );
}

function DynamoConnectionItem({ connection }: { connection: MongoConnection }) {
  const [tabs, setTabs] = useAtom(queryTabsAtom);
  const [, setActiveTabId] = useAtom(activeQueryTabIdAtom);
  const [collectionsMap, setCollectionsMap] = useAtom(
    mongoConnectionToCollectionsAtom
  );
  const [isOpen, setIsOpen] = useState(false);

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
    if (connection.uri) fetchTables();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.uri]);

  const handleClick = (table: string) => {
    const query = `SELECT * FROM "${table}"`;
    const newTab: QueryTab = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: table || `Query ${tabs.length + 1}`,
      query,
      connectionUri: connection.uri,
      connectionType: "dynamodb",
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  return (
    <Collapsible open={isOpen} onOpenChange={setIsOpen}>
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton className="justify-between">
            <Zap className="size-4" />
            <span>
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
                  className="cursor-pointer"
                >
                  {table}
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
  );
}
