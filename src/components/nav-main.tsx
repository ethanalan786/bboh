"use client"

import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import {
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarGroupContent,
} from "@/components/ui/sidebar"
import { HugeiconsIcon } from "@hugeicons/react"
import { ArrowRight01Icon } from "@hugeicons/core-free-icons"
import { Button } from "@/components/ui/button"
import { ClipboardMinus, BadgeDollarSign } from "lucide-react"
import Link from "next/link"
import { useState } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"

export function NavMain({
  items,
  viewMode = "admin",
}: {
  items: {
    title: string
    url: string
    icon?: React.ReactNode
    isActive?: boolean
    items?: {
      title: string
      url: string
      disabled?: boolean
    }[]
  }[]
  viewMode?: "admin" | "front-desk" | "inventory" | "bistro"
}) {
  const [squareDialogOpen, setSquareDialogOpen] = useState(false)

  const handleSquareClick = (e: React.MouseEvent) => {
    e.preventDefault()
    setSquareDialogOpen(true)
  }

  // Filter items based on view mode
  const filteredItems = items.map((item) => {
    if (viewMode === "inventory" && item.items) {
      // Filter out Sales from Burn Box and Box Apparel
      const filteredSubItems = item.items.filter(
        (subItem) => subItem.title !== "Sales"
      )
      return { ...item, items: filteredSubItems }
    }
    if (viewMode === "bistro" && item.items) {
      // For bistro view, show all items for Burn Box Bistro section
      // This is handled in the sidebar filtering
      return item
    }
    return item
  })

  return (
    <SidebarGroup>
      <SidebarGroupContent className="flex flex-col gap-2">
        <SidebarMenu>
          <SidebarMenuItem className="flex items-center gap-2">
            <Link className="w-full" href="/dashboard/admin/">
              <SidebarMenuButton
                tooltip="Quick Create"
                className="min-w-8 bg-primary text-primary-foreground duration-200 ease-linear hover:bg-primary/90 hover:text-primary-foreground active:bg-primary/90 active:text-primary-foreground"
              >
                <BadgeDollarSign />
                <span>View Dashboard</span>
              </SidebarMenuButton>
            </Link>
            <Link className="cursor-pointer" href="/dashboard/admin/">
            <Button
              size="icon"
              className="size-8 group-data-[collapsible=icon]:opacity-0"
              variant="outline"
            >
              <ClipboardMinus />
              <span className="sr-only">All Reports</span>
            </Button>
            </Link>
          </SidebarMenuItem>
        </SidebarMenu>
        <SidebarMenu>
          <SidebarGroupLabel>MAIN MENU</SidebarGroupLabel>
          {filteredItems.map((item) => (
            <Collapsible
              key={item.title}
              defaultOpen={item.isActive}
              className="group/collapsible"
              render={<SidebarMenuItem />}
            >
              <CollapsibleTrigger
                render={<SidebarMenuButton tooltip={item.title} />}
              >
                {item.icon}
                <span>{item.title}</span>
                <HugeiconsIcon icon={ArrowRight01Icon} strokeWidth={2} className="ml-auto transition-transform duration-200 group-data-open/collapsible:rotate-90" />
              </CollapsibleTrigger>
              <CollapsibleContent>
                <SidebarMenuSub>
                  {item.items?.map((subItem) => (
                    <SidebarMenuSubItem key={subItem.title}>
                      {subItem.disabled ? (
                        <SidebarMenuSubButton
                          render={<button onClick={handleSquareClick} />}
                          className="opacity-50 cursor-not-allowed"
                        >
                          <span>{subItem.title}</span>
                        </SidebarMenuSubButton>
                      ) : (
                        <SidebarMenuSubButton render={<a href={subItem.url} />}>
                          <span>{subItem.title}</span>
                        </SidebarMenuSubButton>
                      )}
                    </SidebarMenuSubItem>
                  ))}
                </SidebarMenuSub>
              </CollapsibleContent>
            </Collapsible>
          ))}
        </SidebarMenu>
      </SidebarGroupContent>

      <Dialog open={squareDialogOpen} onOpenChange={setSquareDialogOpen}>
        <DialogContent className="max-w-md border-white/10 bg-[#0a0a0a] text-white">
          <DialogHeader>
            <DialogTitle>Square Integration Disabled</DialogTitle>
          </DialogHeader>
          <div className="py-4 space-y-4">
            <p className="text-sm text-white/60">
              The Square integration is currently disabled. This feature is temporarily unavailable due to maintenance and configuration updates.
            </p>
            <div className="p-4 bg-amber-500/10 border border-amber-500/20 rounded-lg">
              <p className="text-sm text-amber-400">
                Reason: System maintenance - Square sync functionality is being reconfigured. Please check back later or contact the administrator for more information.
              </p>
            </div>
          </div>
          <Button onClick={() => setSquareDialogOpen(false)} className="w-full bg-white text-black hover:bg-white/90">Close</Button>
        </DialogContent>
      </Dialog>
    </SidebarGroup>
  )
}
