"use client"

import { useSession } from "next-auth/react"
import * as React from "react"

import { NavMain } from "@/components/nav-main"
import { NavUser } from "@/components/nav-user"
import { TeamSwitcher } from "@/components/team-switcher"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarRail,
} from "@/components/ui/sidebar"
import { Clock, Package, ShoppingCart, HelpCircleIcon, LayoutBottomIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconBrandCodesandbox, IconShirtFilled } from '@tabler/icons-react'

const data = {
  teams: [
    {
      name: "Burn Box",
      logo: (
        <HugeiconsIcon icon={LayoutBottomIcon} strokeWidth={2} />
      ),
      plan: "Employee Portal",
    }
  ],
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard/employee",
      icon: (
        <HugeiconsIcon icon={LayoutBottomIcon} strokeWidth={2} />
      ),
      isActive: true,
      items: []
    },
    {
      title: "Burn Box",
      url: "#",
      icon: (
        <IconBrandCodesandbox stroke={2.5} className="w-9 h-9"/>
      ),
      isActive: false,
      items: [
        {
          title: "Ingredients",
          url: "/dashboard/employee/burn-box/ingredients",
        },
        {
          title: "Recipes",
          url: "/dashboard/employee/burn-box/recipes",
        },
        {
          title: "Inventory",
          url: "/dashboard/employee/burn-box/inventory",
        },
        {
          title: "Adjustments",
          url: "/dashboard/employee/burn-box/adjustments",
        },
        {
          title: "Sales",
          url: "/dashboard/employee/burn-box/sales",
        },
      ],
    },
    {
      title: "Box Apparel",
      url: "#",
      icon: (
        <IconShirtFilled className="w-9 h-9"/>
      ),
      isActive: false,
      items: [
        {
          title: "Products",
          url: "/dashboard/employee/box-apparel/products",
        },
        {
          title: "Inventory",
          url: "/dashboard/employee/box-apparel/inventory",
        },
        {
          title: "Sales",
          url: "/dashboard/employee/box-apparel/sales",
        },
      ],
    },
  ],
}

export function EmployeeSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()

  const user = session?.user ? {
    name: session.user.name || "User",
    email: session.user.email || "",
    avatar: "/avatars/shadcn.jpg",
  } : {
    name: "Guest",
    email: "",
    avatar: "/avatars/shadcn.jpg",
  }

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={data.teams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <SidebarGroup>
          <SidebarGroupLabel>SUPPORT</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href="/dashboard/employee/help" />}>
                  <HugeiconsIcon icon={HelpCircleIcon} strokeWidth={2} />
                  <span>Help &amp; Guide</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  )
}
