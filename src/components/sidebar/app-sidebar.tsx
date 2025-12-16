"use client";

import { Settings } from "lucide-react";
import * as React from "react";

import { ConnectionsManagerDialog } from "@/components/connections/ConnectionsManagerDialog";
import { ConnectionsNav, NavMain } from "@/components/sidebar/nav-main";
import { NavProjects } from "@/components/sidebar/nav-projects";
import { NavSecondary } from "@/components/sidebar/nav-secondary";
import { NavUser } from "@/components/sidebar/nav-user";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar";
import { useState } from "react";

const data = {
  user: {
    name: "shadcn",
    email: "m@example.com",
    avatar: "/avatars/shadcn.jpg",
  },
  navMain: [],
  navSecondary: [],
  projects: [],
};

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { open } = useSidebar();
  const [manageConnectionsOpen, setManageConnectionsOpen] = useState(false);
  return (
    <Sidebar
      collapsible="icon"
      variant={open ? "inset" : "floating"}
      {...props}
    >
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <a href="#">
                <div className="bg-sidebar-primary text-sidebar-primary-foreground flex aspect-square size-8 items-center justify-center rounded-lg">
                  <span className="text-xl">🥭</span>
                </div>
                <div className="grid flex-1 text-left text-sm leading-tight">
                  <span className="truncate font-medium">mangodb</span>
                  <span className="truncate text-xs">Pro</span>
                </div>
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => setManageConnectionsOpen(true)}>
              <Settings className="size-4" />
              <span>Manage Connections</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <ConnectionsNav />
        <NavProjects projects={data.projects} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={data.user} />
      </SidebarFooter>
      <ConnectionsManagerDialog
        open={manageConnectionsOpen}
        onOpenChange={setManageConnectionsOpen}
      />
    </Sidebar>
  );
}
