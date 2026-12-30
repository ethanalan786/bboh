"use client"

import { useSession } from "next-auth/react"
import * as React from "react"
import { usePathname } from "next/navigation"

import { NavMain } from "@/components/nav-main"
import { NavProjects } from "@/components/nav-projects"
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
import { CropIcon, FileTextIcon, HelpCircleIcon, LayoutBottomIcon, MapsIcon, PieChartIcon, Settings01Icon, SparklesIcon, UserGroupIcon, UsersIcon, CurrencyIcon, PackageXIcon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { IconBrandCodesandbox, IconShirtFilled } from '@tabler/icons-react'
import { useViewMode } from "@/hooks/use-view-mode"

const data = {
  teams: [
    {
      name: "Burn Box",
      logo: (
        <HugeiconsIcon icon={LayoutBottomIcon} strokeWidth={2} />
      ),
      plan: "Operations Hub",
    }
  ],
  navMain: [
    {
      title: "Burn Box",
      url: "#",
      icon: (
        <IconBrandCodesandbox stroke={2.5} className="w-9 h-9"/>
      ),
      isActive: true,
      items: [
        {
          title: "Ingredients",
          url: "/dashboard/admin/burn-box/ingredients",
        },
        {
          title: "Recipes",
          url: "/dashboard/admin/burn-box/recipes",
        },
        {
          title: "Inventory",
          url: "/dashboard/admin/burn-box/inventory",
        },
        {
          title: "Adjustments",
          url: "/dashboard/admin/burn-box/adjustments",
        },
        {
          title: "Sales",
          url: "/dashboard/admin/burn-box/sales",
        },
        {
          title: "Purchases",
          url: "/dashboard/admin/burn-box/purchases",
        },
        {
          title: "Memberships",
          url: "/dashboard/admin/burn-box/memberships",
        },
      ],
    },
    {
      title: "Box Apparel",
      url: "#",
      icon: (
        <IconShirtFilled className="w-9 h-9"/>
      ),
      items: [
        {
          title: "Products",
          url: "/dashboard/admin/box-apparel/products",
        },
        {
          title: "Inventory",
          url: "/dashboard/admin/box-apparel/inventory",
        },
        {
          title: "Sales",
          url: "/dashboard/admin/box-apparel/sales",
        },
        {
          title: "Purchases",
          url: "/dashboard/admin/box-apparel/purchases",
        },
      ],
    },
    {
      title: "Burn Box Bistro",
      url: "#",
      icon: (
        <HugeiconsIcon icon={PackageXIcon} strokeWidth={2} />
      ),
      items: [
        {
          title: "Products",
          url: "/dashboard/admin/bistro/products",
        },
        {
          title: "Inventory",
          url: "/dashboard/admin/bistro/inventory",
        },
        {
          title: "Sales",
          url: "/dashboard/admin/bistro/sales",
        },
        {
          title: "Customers",
          url: "/dashboard/admin/bistro/customers",
        },
        {
          title: "Square Sync",
          url: "/dashboard/admin/bistro/square-sync",
          disabled: true,
        },
      ],
    },
    {
      title: "Purchases",
      url: "#",
      icon: (
        <HugeiconsIcon icon={CropIcon} strokeWidth={2} />
      ),
      items: [
        {
          title: "Invoices",
          url: "/dashboard/admin/purchases/invoices",
        },
        {
          title: "Suppliers",
          url: "/dashboard/admin/purchases/suppliers",
        }
      ],
    },
    {
      title: "Box Emp. Attendance",
      url: "#",
      icon: (
        <HugeiconsIcon icon={UserGroupIcon} strokeWidth={2} />
      ),
      items: [
        {
          title: "Live Dashboard",
          url: "/dashboard/admin/attendance",
        },
        {
          title: "Records",
          url: "/dashboard/admin/attendance/records",
        },
        {
          title: "Working Hours",
          url: "/dashboard/admin/attendance/working-hours",
        },
        {
          title: "Timeline",
          url: "/dashboard/admin/attendance/timeline",
        },
      ],
    },

  ],
  projects: [
    {
      name: "Reports",
      url: "/dashboard/admin/reports/",
      icon: (
        <HugeiconsIcon icon={FileTextIcon} strokeWidth={2} />
      ),
      context: "both",
    },
    {
      name: "Membership Reports",
      url: "/dashboard/admin/reports/membership-detailed",
      icon: (
        <HugeiconsIcon icon={PieChartIcon} strokeWidth={2} />
      ),
      context: "both",
    },
    {
      name: "Daily Cash Count",
      url: "/dashboard/admin/cash-count",
      icon: (
        <HugeiconsIcon icon={CurrencyIcon} strokeWidth={2} />
      ),
    },
    {
      name: "GymMaster Reconciliation",
      url: "/dashboard/admin/gymmaster-reconcilation",
      icon: (
        <HugeiconsIcon icon={MapsIcon} strokeWidth={2} />
      ),
    }
  ],
}

export function AppSidebar({ ...props }: React.ComponentProps<typeof Sidebar>) {
  const { data: session } = useSession()
  const { viewMode } = useViewMode()
  const pathname = usePathname()

  // Use real user data from session, or fallback to empty object if not authenticated
  const user = session?.user ? {
    name: session.user.name || "User",
    email: session.user.email || "",
    avatar: "/avatars/shadcn.jpg",
  } : {
    name: "Guest",
    email: "",
    avatar: "/avatars/shadcn.jpg",
  }

  // Determine context based on current pathname and URL parameters
  const isBurnBoxPage = pathname?.includes("/burn-box/")
  const isBoxApparelPage = pathname?.includes("/box-apparel/")
  const isBistroPage = pathname?.includes("/bistro/")
  const isReportsPage = pathname?.includes("/reports/")
  const isPurchasesPage = pathname?.includes("/purchases/")
  const isAttendancePage = pathname?.includes("/attendance/")
  const isMembershipsPage = pathname?.includes("/memberships") || pathname?.includes("/members")
  const isBurnBoxMembershipsPage = pathname?.includes("/burn-box/memberships")
  const isMainAdminPage = pathname === "/dashboard/admin"

  // Check for context parameter
  const contextParam = typeof window !== 'undefined'
    ? new URLSearchParams(window.location.search).get('context')
    : null
  const isBurnBoxContext = contextParam === "burn-box"
  const isBoxApparelContext = contextParam === "box-apparel"
  const isBistroContext = contextParam === "bistro"

  // Filter nav items based on view mode and current context
  const filteredNavMain = data.navMain.filter(item => {
    // View mode filtering (highest priority)
    if (viewMode === "inventory") {
      return ["Burn Box", "Box Apparel", "Burn Box Bistro", "Purchases"].includes(item.title)
    }
    if (viewMode === "bistro") {
      return ["Burn Box Bistro"].includes(item.title)
    }

    // Admin view mode: always show all nav items regardless of page context
    if (viewMode === "admin") {
      return true
    }

    // Context-aware filtering: Only show relevant section based on current page
    if (isMainAdminPage) {
      // Main admin page: show all
      return true
    }
    if (isBurnBoxPage || (isReportsPage && isBurnBoxContext)) {
      return item.title === "Burn Box"
    }
    if (isBoxApparelPage || (isReportsPage && isBoxApparelContext)) {
      return item.title === "Box Apparel"
    }
    if (isBistroPage || (isReportsPage && isBistroContext)) {
      return item.title === "Burn Box Bistro"
    }
    if (isPurchasesPage) {
      return item.title === "Purchases"
    }
    if (isAttendancePage) {
      return item.title === "Box Emp. Attendance"
    }
    if (isMembershipsPage && !isBurnBoxMembershipsPage) {
      return item.title === "Burn Box"
    }
    if (isBurnBoxMembershipsPage) {
      return item.title === "Burn Box"
    }
    if (isReportsPage && !isBurnBoxContext && !isBoxApparelContext && !isBistroContext) {
      // Hide all nav sections in reports view when no context
      return false
    }

    // Default: show all
    return true
  })

  // Filter projects based on view mode and current context
  const filteredProjects = data.projects.filter(project => {
    // View mode filtering (highest priority)
    if (viewMode === "inventory") {
      // Show only Reports in inventory view, hide GymMaster
      return project.name === "Reports"
    }

    // Admin view mode: always show all projects regardless of page context
    if (viewMode === "admin") {
      return true
    }

    // Context-aware filtering
    if (isMainAdminPage) {
      // Main admin page: show all projects
      return true
    }
    if (isBurnBoxPage || isBoxApparelPage || isReportsPage) {
      // On inventory pages or reports page: only show Reports, hide GymMaster
      return project.name === "Reports"
    }
    if (isPurchasesPage) {
      // On purchases page: show all projects
      return true
    }
    if (isAttendancePage) {
      // On attendance page: show all projects
      return true
    }
    if (isMembershipsPage) {
      // On memberships page: show all projects
      return true
    }

    // Default: show all
    return true
  })

  // Update team name to show current view mode when in preview mode
  const updatedTeams = data.teams.map(team => ({
    ...team,
    name: viewMode === "admin" ? team.name : `${team.name} (${viewMode.charAt(0).toUpperCase() + viewMode.slice(1).replace('-', ' ')} View)`,
    plan: viewMode === "admin" ? team.plan : "Preview Mode",
    logo: viewMode === "admin" ? team.logo : (
      <div className="relative">
        {team.logo}
        <span className="absolute -top-1 -right-1 flex h-3 w-3">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
          <span className="relative inline-flex rounded-full h-3 w-3 bg-amber-500"></span>
        </span>
      </div>
    )
  }))

  return (
    <Sidebar collapsible="icon" {...props}>
      <SidebarHeader>
        <TeamSwitcher teams={updatedTeams} />
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={filteredNavMain} viewMode={viewMode} />
        {filteredProjects.length > 0 && <NavProjects projects={filteredProjects} />}
        <SidebarGroup>
          <SidebarGroupLabel>SUPPORT</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton render={<a href="/dashboard/admin/help" />}>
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
