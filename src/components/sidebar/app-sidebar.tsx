"use client";

import * as React from "react";

import { ConnectionsManagerDialog } from "@/components/connections/ConnectionsManagerDialog";
import { ConnectionsNav } from "@/components/sidebar/nav-main";
import { mongoConnectionsAtom } from "@/atoms/mongoConnectionsAtom";
import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { Plus } from "lucide-react";
import { useAtom } from "jotai/react";
import { useState } from "react";

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { open } = useSidebar();
  const [manageConnectionsOpen, setManageConnectionsOpen] = useState(false);
  const [connections] = useAtom(mongoConnectionsAtom);

  return (
    <Sidebar
      collapsible="icon"
      variant={open ? "inset" : "floating"}
      {...props}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg">
              <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                <span className="text-xl">🥭</span>
              </div>
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-medium">mangodb</span>
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        {connections.length === 0 ? (
          <div className="flex flex-col items-center gap-3 px-4 py-8 text-center">
            <p className="text-sm text-muted-foreground">No connections yet</p>
            <SidebarMenuButton
              onClick={() => setManageConnectionsOpen(true)}
              className="w-full justify-center"
            >
              <Plus className="size-4" />
              <span>Add Connection</span>
            </SidebarMenuButton>
          </div>
        ) : (
          <>
            <ConnectionsNav />
            <SidebarMenu className="px-2">
              <SidebarMenuItem>
                <SidebarMenuButton
                  onClick={() => setManageConnectionsOpen(true)}
                  className="text-muted-foreground"
                >
                  <Plus className="size-4" />
                  <span>Add Connection</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </>
        )}
      </SidebarContent>
      <ConnectionsManagerDialog
        open={manageConnectionsOpen}
        onOpenChange={setManageConnectionsOpen}
      />
    </Sidebar>
  );
}
