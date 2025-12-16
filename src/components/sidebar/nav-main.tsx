"use client";

import {
  ChevronDown,
  ChevronRight,
  TableIcon,
  type LucideIcon,
} from "lucide-react";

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
  SidebarMenuAction,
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
          <Collapsible key={item.title} asChild defaultOpen={item.isActive}>
            <SidebarMenuItem>
              <SidebarMenuButton asChild tooltip={item.title}>
                <a href={item.url}>
                  <item.icon />
                  <span>{item.title}</span>
                </a>
              </SidebarMenuButton>
              {item.items?.length ? (
                <>
                  <CollapsibleTrigger asChild>
                    <SidebarMenuAction className="data-[state=open]:rotate-90">
                      <ChevronRight />
                      <span className="sr-only">Toggle</span>
                    </SidebarMenuAction>
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <SidebarMenuSub>
                      {item.items?.map((subItem) => (
                        <SidebarMenuSubItem key={subItem.title}>
                          <SidebarMenuSubButton asChild>
                            <a href={subItem.url}>
                              <span>{subItem.title}</span>
                            </a>
                          </SidebarMenuSubButton>
                        </SidebarMenuSubItem>
                      ))}
                    </SidebarMenuSub>
                  </CollapsibleContent>
                </>
              ) : null}
            </SidebarMenuItem>
          </Collapsible>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  );
}

export function ConnectionsNav() {
  const [connections] = useAtom(mongoConnectionsAtom);
  return (
    <SidebarGroup>
      <SidebarGroupLabel>Mongo</SidebarGroupLabel>
      <SidebarMenu>
        {connections.map((c) => (
          <MongoConnectionItem key={c.id} connection={c} />
        ))}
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
  const [isCollapsed, setIsCollapsed] = useState(false);

  const collections = useMemo(() => {
    const cols = collectionsMap[connection.id] ?? [];
    return [...cols].sort((a, b) => a.localeCompare(b));
  }, [collectionsMap, connection.id]);

  useEffect(() => {
    const fetchTables = async () => {
      try {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        const result = await (window as any).ipcRenderer.listCollections(
          connection.uri
        );
        if (result.success && result.collections) {
          setCollectionsMap({
            ...collectionsMap,
            [connection.id]: result.collections as string[],
          });
        } else {
          console.error("Failed to fetch collections:", result.error);
        }
      } catch (error) {
        console.error("Error fetching collections:", error);
      }
    };
    if (connection.uri) {
      fetchTables();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [connection.uri]);

  const handleClick = (table: string) => {
    const query = `db.getCollection("${table}").find({})`;
    const newTab: QueryTab = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      label: deriveBaseLabel(query, table || `Query ${tabs.length + 1}`),
      query,
      connectionUri: connection.uri,
    };
    setTabs([...tabs, newTab]);
    setActiveTabId(newTab.id);
  };

  return (
    <Collapsible
      open={isCollapsed}
      defaultOpen={isCollapsed}
      onOpenChange={setIsCollapsed}
    >
      <SidebarMenuItem>
        <CollapsibleTrigger asChild>
          <SidebarMenuButton className="justify-between">
            <TableIcon />
            <span>
              {connection.name} ({collections.length})
            </span>
            {collections.length > 0 && (
              <ChevronDown className={cn(isCollapsed && "rotate-180")} />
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
