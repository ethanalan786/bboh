import { useEffect } from 'react'
import * as React from 'react'
import { useSession } from 'next-auth/react'
import { useSearchParams } from 'next/navigation'

type ViewMode = "admin" | "front-desk" | "inventory"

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
  const searchParams = useSearchParams()

  useEffect(() => {
    // Check URL parameter first
    const viewParam = searchParams.get('view') as ViewMode | null
    if (viewParam && ['admin', 'front-desk', 'inventory'].includes(viewParam)) {
      setViewMode(viewParam)
      localStorage.setItem('admin-view-mode', viewParam)
    } else {
      // Fall back to localStorage
      const savedView = localStorage.getItem("admin-view-mode") as ViewMode | null
      if (savedView) {
        setViewMode(savedView)
      }
    }
  }, [searchParams])

  const setView = (newView: ViewMode) => {
    setViewMode(newView)
    localStorage.setItem("admin-view-mode", newView)
  }

  return { viewMode, setView }
}
