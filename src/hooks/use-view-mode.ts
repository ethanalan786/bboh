import { useEffect } from 'react'
import * as React from 'react'
import { useSession } from 'next-auth/react'

type ViewMode = "admin" | "front-desk" | "inventory" | "bistro"

/**
 * Hook to reset admin view mode when accessing admin pages
 * This ensures admins always see their normal admin interface
 */
export function useResetViewMode() {
  const { data: session } = useSession()

  useEffect(() => {
    if (session?.user?.role === 'ADMIN') {
      localStorage.setItem('admin-view-mode', 'admin')
    }
  }, [session])
}

/**
 * Hook to get and set the current view mode
 */
export function useViewMode() {
  const [viewMode, setViewMode] = React.useState<ViewMode>("admin")

  useEffect(() => {
    // Only run on client side
    if (typeof window === 'undefined') return

    // Check URL parameter first
    const urlParams = new URLSearchParams(window.location.search)
    const viewParam = urlParams.get('view') as ViewMode | null
    if (viewParam && ['admin', 'front-desk', 'inventory', 'bistro'].includes(viewParam)) {
      setViewMode(viewParam)
      localStorage.setItem('admin-view-mode', viewParam)
    } else {
      // Fall back to localStorage
      const savedView = localStorage.getItem("admin-view-mode") as ViewMode | null
      if (savedView) {
        setViewMode(savedView)
      }
    }
  }, [])

  const setView = (newView: ViewMode) => {
    setViewMode(newView)
    localStorage.setItem("admin-view-mode", newView)
  }

  return { viewMode, setView }
}
