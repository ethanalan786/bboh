"use client"

import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem
} from "@/components/ui/sidebar"
import { Bookmark } from "lucide-react"
import { useEffect, useState } from "react"
import { usePathname } from "next/navigation"
import { useViewMode } from "@/hooks/use-view-mode"

export function NavProjects({
  projects,
}: {
  projects: {
    name: string
    url: string
    icon: React.ReactNode
    context?: string
  }[]
}) {
  const [bookmarks, setBookmarks] = useState<Array<{ reportId: string; reportTitle: string }>>([])
  const [loading, setLoading] = useState(true)
  const pathname = usePathname()
  const { viewMode } = useViewMode()

  useEffect(() => {
    const fetchBookmarks = async () => {
      try {
        const response = await fetch('/api/reports/bookmarks')
        if (!response.ok) throw new Error('Failed to fetch bookmarks')

        const data = await response.json()
        setBookmarks(data.bookmarks || [])
      } catch (error) {
        console.error('Error fetching bookmarks:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchBookmarks()
  }, [])

  // Determine context based on current pathname or view mode
  const getContextParam = () => {
    if (pathname?.includes("/burn-box/")) return "burn-box"
    if (pathname?.includes("/box-apparel/")) return "box-apparel"
    // If in inventory view mode on main admin page, default to burn-box
    if (viewMode === "inventory" && pathname === "/dashboard/admin") return "burn-box"
    return ""
  }

  const contextParam = getContextParam()

  return (
    <SidebarGroup className="group-data-[collapsible=icon]:hidden">
      <SidebarGroupLabel>REPORTS</SidebarGroupLabel>
      <SidebarMenu>
        {projects.map((item) => {
          // Add context parameter to URL if navigating from specific section or inventory view
          const href = item.name === "Reports" && contextParam
            ? `${item.url}?context=${contextParam}`
            : item.url

          return (
            <SidebarMenuItem key={item.name}>
              <SidebarMenuButton render={<a href={href} />}>
                {item.icon}
                <span>{item.name}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          )
        })}
        {!loading && bookmarks.length > 0 && bookmarks.map((bookmark) => (
          <SidebarMenuItem key={bookmark.reportId}>
            <SidebarMenuButton render={<a href={bookmark.reportId} />}>
              <Bookmark size={16} className="text-yellow-400 fill-yellow-400" />
              <span>{bookmark.reportTitle}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarGroup>
  )
}