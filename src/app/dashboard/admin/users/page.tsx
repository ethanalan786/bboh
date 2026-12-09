'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AppSidebar } from "@/components/app-sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Separator } from "@/components/ui/separator"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  Badge
} from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Search,
  Filter,
  RefreshCw,
  MoreHorizontal,
  UserPlus,
  Shield,
  ShieldCheck,
  Trash2,
  Mail,
  Phone,
  MapPin,
  Edit,
  Send,
  AlertCircle,
  CheckCircle,
  Copy
} from "lucide-react"
import { UserEditDialog } from "@/components/users/user-edit-dialog"
import { UserCreateDialog } from "@/components/users/user-create-dialog"
import { UserPurgeDialog } from "@/components/users/user-purge-dialog"
import { DeleteConfirmationDialog } from "@/components/shared/delete-confirmation-dialog"
import { AlertDialog } from "@/components/shared/alert-dialog"
import { format } from "date-fns"

interface User {
  id: string
  email: string
  name: string
  role: string
  image?: string
  phone?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  isActive?: boolean
  activityCount?: number
  createdAt: string
  updatedAt: string
}

const UsersPage = () => {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [users, setUsers] = useState<User[]>([])
  const [filteredUsers, setFilteredUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  
  // Filter states
  const [searchQuery, setSearchQuery] = useState("")
  const [roleFilter, setRoleFilter] = useState("all")

  // Tab state
  const [activeTab, setActiveTab] = useState<"users" | "invites">("users")
  
  // Edit dialog states
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)
  
  // Create dialog states
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  
  // Delete dialog states
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [userToDelete, setUserToDelete] = useState<User | null>(null)
  const [purgeDialogOpen, setPurgeDialogOpen] = useState(false)
  const [userToPurge, setUserToPurge] = useState<User | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  // Employee invite dialog states
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteLoading, setInviteLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [inviteError, setInviteError] = useState('')
  const [inviteSuccess, setInviteSuccess] = useState('')

  // Employee invites list state
  const [invites, setInvites] = useState<any[]>([])
  const [invitesLoading, setInvitesLoading] = useState(false)
  const [updatingInvite, setUpdatingInvite] = useState<string | null>(null)

  // Alert dialog state
  const [alertOpen, setAlertOpen] = useState(false)
  const [alertTitle, setAlertTitle] = useState('')
  const [alertDescription, setAlertDescription] = useState('')
  const [alertType, setAlertType] = useState<'success' | 'error' | 'info'>('info')

  const showAlert = (title: string, description?: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlertTitle(title)
    setAlertDescription(description || '')
    setAlertType(type)
    setAlertOpen(true)
  }
  
  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role");
    }
  }, [status, session, router])

  const fetchUsers = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/users")
      const data = await response.json()

      if (response.ok) {
        setUsers(data.users || [])
        setFilteredUsers(data.users || [])
      } else {
        console.error("API Error:", data)
      }
    } catch (error) {
      console.error("Error fetching users:", error)
    } finally {
      setLoading(false)
    }
  }

  const fetchInvites = async () => {
    try {
      setInvitesLoading(true)
      const response = await fetch("/api/employee-invites")
      const data = await response.json()

      if (response.ok) {
        setInvites(data.invites || [])
      } else {
        console.error("API Error:", data)
      }
    } catch (error) {
      console.error("Error fetching invites:", error)
    } finally {
      setInvitesLoading(false)
    }
  }

  useEffect(() => {
    fetchUsers()
  }, [])

  useEffect(() => {
    if (activeTab === "invites") {
      fetchInvites()
    }
  }, [activeTab])

  // Apply filters
  useEffect(() => {
    let filtered = [...users]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (u) =>
          (u.name?.toLowerCase() || "").includes(query) ||
          (u.email?.toLowerCase() || "").includes(query)
      )
    }

    if (roleFilter !== "all") {
      filtered = filtered.filter((u) => u.role === roleFilter)
    }

    setFilteredUsers(filtered)
  }, [searchQuery, roleFilter, users])

  const handleDeleteUser = (user: User) => {
    // Prevent users from deleting themselves
    if (user.id === session?.user?.id) {
      showAlert("Cannot Delete", "You cannot delete your own account.", 'error')
      return
    }
    // Users with related records get the deactivate/purge choice dialog
    if ((user.activityCount ?? 0) > 0) {
      setUserToPurge(user)
      setPurgeDialogOpen(true)
      return
    }
    setUserToDelete(user)
    setDeleteDialogOpen(true)
  }

  const confirmDeleteUser = async () => {
    if (!userToDelete) return

    try {
      setIsDeleting(true)
      const response = await fetch(`/api/users/${userToDelete.id}`, {
        method: "DELETE"
      })

      if (response.ok) {
        const data = await response.json().catch(() => null)
        setDeleteDialogOpen(false)
        setUserToDelete(null)
        await fetchUsers()
        if (data?.deactivated) {
          showAlert("User Deactivated", data.message || "User deactivated — they have activity records that can't be deleted.", 'info')
        }
      } else {
        const errorData = await response.json()
        showAlert("Error", errorData.error || "Failed to delete user", 'error')
      }
    } catch (error) {
      console.error("Error deleting user:", error)
      showAlert("Error", "Failed to delete user", 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleToggleActive = async (user: User, isActive: boolean) => {
    try {
      const response = await fetch("/api/users", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: user.id, isActive })
      })

      if (response.ok) {
        await fetchUsers()
      } else {
        const errorData = await response.json()
        showAlert("Error", errorData.error || "Failed to update user", 'error')
      }
    } catch (error) {
      console.error("Error updating user:", error)
      showAlert("Error", "Failed to update user", 'error')
    }
  }

  const handlePurgeAction = async (action: 'deactivate' | 'purge', confirmEmail?: string) => {
    if (!userToPurge) return

    try {
      setIsDeleting(true)
      const response = await fetch(`/api/users/${userToPurge.id}`, {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, confirmEmail })
      })

      const data = await response.json().catch(() => null)

      if (response.ok) {
        setPurgeDialogOpen(false)
        setUserToPurge(null)
        await fetchUsers()
        if (data?.purged) {
          showAlert("Success", "User and all related data permanently deleted.", 'success')
        } else if (data?.deactivated) {
          showAlert("User Deactivated", data.message || "User deactivated — their history was preserved.", 'info')
        }
      } else {
        showAlert("Error", data?.error || data?.details || "Failed to delete user", 'error')
      }
    } catch (error) {
      console.error("Error deleting user:", error)
      showAlert("Error", "Failed to delete user", 'error')
    } finally {
      setIsDeleting(false)
    }
  }

  const handleEditUser = (user: User) => {
    setEditingUser(user)
    setIsEditDialogOpen(true)
  }

  const handleUserUpdate = async (data: any) => {
    if (!editingUser) return

    try {
      setIsUpdating(true)
      const response = await fetch("/api/users", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          id: editingUser.id,
          ...data
        })
      })

      if (response.ok) {
        setIsEditDialogOpen(false)
        setEditingUser(null)
        await fetchUsers()
      } else {
        const errorData = await response.json()
        showAlert("Error", errorData.error || "Failed to update user", 'error')
      }
    } catch (error) {
      console.error("Error updating user:", error)
      showAlert("Error", "Failed to update user", 'error')
    } finally {
      setIsUpdating(false)
    }
  }

  const handleUserCreate = async (data: any) => {
    try {
      setIsCreating(true)
      const response = await fetch("/api/employee-invites", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          email: data.email,
          role: data.role,
          name: data.name
        })
      })

      if (response.ok) {
        const responseData = await response.json()
        setIsCreateDialogOpen(false)
        showAlert("Invite Sent", `Invite sent successfully to ${data.email}\n\n⚠️ Please tell the employee to check their spam folder if they don't receive the email within a few minutes.`, 'success')
        // Refresh invites list since we're now using invites
        if (activeTab === "invites") {
          await fetchInvites()
        }
      } else {
        const errorData = await response.json()
        showAlert("Error", errorData.error || "Failed to send invite", 'error')
      }
    } catch (error) {
      console.error("Error sending invite:", error)
      showAlert("Error", "Failed to send invite", 'error')
    } finally {
      setIsCreating(false)
    }
  }

  const handleSendEmployeeInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setInviteError('')
    setInviteSuccess('')
    setInviteLink('')
    setInviteLoading(true)

    try {
      const response = await fetch('/api/employee-invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: inviteEmail })
      })

      const data = await response.json()

      if (response.ok) {
        setInviteSuccess('Invite sent successfully! Please tell the employee to check their spam folder if they don\'t receive the email within a few minutes.')
        setInviteLink(data.inviteLink)
        setInviteEmail('')
      } else {
        setInviteError(data.error || 'Failed to send invite')
      }
    } catch (err) {
      console.error('Error sending invite:', err)
      setInviteError('An error occurred. Please try again.')
    } finally {
      setInviteLoading(false)
    }
  }

  const handleCopyInviteLink = () => {
    navigator.clipboard.writeText(inviteLink)
    showAlert("Copied", "Invite link copied to clipboard!", 'success')
  }

  const handleRevokeInvite = async (inviteId: string) => {
    if (!confirm('Are you sure you want to revoke this invite?')) return

    try {
      setUpdatingInvite(inviteId)
      const response = await fetch('/api/employee-invites', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId, action: 'revoke' })
      })

      if (response.ok) {
        await fetchInvites()
        showAlert("Success", "Invite revoked successfully", 'success')
      } else {
        const data = await response.json()
        showAlert("Error", data.error || 'Failed to revoke invite', 'error')
      }
    } catch (error) {
      console.error('Error revoking invite:', error)
      showAlert("Error", 'Failed to revoke invite', 'error')
    } finally {
      setUpdatingInvite(null)
    }
  }

  const handleResendInvite = async (inviteId: string, email: string) => {
    if (!confirm(`Resend invite to ${email}?`)) return

    try {
      setUpdatingInvite(inviteId)
      const response = await fetch('/api/employee-invites', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ inviteId, action: 'resend' })
      })

      if (response.ok) {
        await fetchInvites()
        showAlert("Success", "Invite resent successfully", 'success')
      } else {
        const data = await response.json()
        showAlert("Error", data.error || 'Failed to resend invite', 'error')
      }
    } catch (error) {
      console.error('Error resending invite:', error)
      showAlert("Error", 'Failed to resend invite', 'error')
    } finally {
      setUpdatingInvite(null)
    }
  }

  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return "bg-purple-500/10 text-purple-500 border-purple-500/20"
      case 'FRONT_DESK':
        return "bg-blue-500/10 text-blue-500 border-blue-500/20"
      case 'INVENTORY':
        return "bg-green-500/10 text-green-500 border-green-500/20"
      case 'CUSTOMER':
        return "bg-orange-500/10 text-orange-500 border-orange-500/20"
      default:
        return "bg-gray-500/10 text-gray-500 border-gray-500/20"
    }
  }

  const getRoleLabel = (role: string) => {
    switch (role) {
      case 'ADMIN':
        return 'Admin'
      case 'FRONT_DESK':
        return 'Front Desk'
      case 'INVENTORY':
        return 'Inventory'
      case 'CUSTOMER':
        return 'Customer'
      default:
        return role
    }
  }

  return (
    <div className="font-archivo">
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator
              orientation="vertical"
              className="mr-2 data-[orientation=vertical]:h-4"
            />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem className="hidden md:block">
                  <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator className="hidden md:block" />
                <BreadcrumbItem>
                  <BreadcrumbPage>Users</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </header>

          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            {/* Page Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Users</h1>
                <p className="text-sm text-muted-foreground">Manage user accounts and permissions</p>
              </div>
              <div className="flex gap-2">
                {activeTab === "users" && (
                  <>
                    <Button
                      onClick={() => setIsCreateDialogOpen(true)}
                    >
                      <UserPlus className="h-4 w-4 mr-2" />
                      Send Invite
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={fetchUsers}
                      disabled={loading}
                    >
                      <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                    </Button>
                  </>
                )}
                {activeTab === "invites" && (
                  <>
                    <Button
                      onClick={() => setInviteDialogOpen(true)}
                    >
                      <Send className="h-4 w-4 mr-2" />
                      Send Invite
                    </Button>
                    <Button
                      variant="outline"
                      size="icon"
                      onClick={fetchInvites}
                      disabled={invitesLoading}
                    >
                      <RefreshCw className={`h-4 w-4 ${invitesLoading ? 'animate-spin' : ''}`} />
                    </Button>
                  </>
                )}
              </div>
            </div>

            {/* Tabs */}
            <div className="flex gap-2 border-b">
              <button
                onClick={() => setActiveTab("users")}
                className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                  activeTab === "users"
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Users
              </button>
              <button
                onClick={() => setActiveTab("invites")}
                className={`px-4 py-2 text-sm font-medium transition-colors border-b-2 ${
                  activeTab === "invites"
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                }`}
              >
                Employee Invites
              </button>
            </div>

            {/* Filters - Only show on Users tab */}
            {activeTab === "users" && (
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search users..."
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex gap-2">
                  <div className="flex rounded-lg border bg-muted p-1">
                  <button
                    onClick={() => setRoleFilter("all")}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      roleFilter === "all"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    All
                  </button>
                  <button
                    onClick={() => setRoleFilter("ADMIN")}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      roleFilter === "ADMIN"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Admin
                  </button>
                  <button
                    onClick={() => setRoleFilter("FRONT_DESK")}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      roleFilter === "FRONT_DESK"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Front Desk
                  </button>
                  <button
                    onClick={() => setRoleFilter("INVENTORY")}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      roleFilter === "INVENTORY"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Inventory
                  </button>
                  <button
                    onClick={() => setRoleFilter("CUSTOMER")}
                    className={`px-3 py-1.5 text-sm font-medium rounded-md transition-colors ${
                      roleFilter === "CUSTOMER"
                        ? "bg-background text-foreground shadow-sm"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    Customer
                  </button>
                </div>
              </div>
            </div>
            )}

            {/* Users Table */}
            {activeTab === "users" && (
              <Card className="overflow-hidden p-0">
                <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Users List</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {loading ? "Loading…" : `${filteredUsers.length} users`}
                    </p>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Contact</TableHead>
                      <TableHead>Location</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {loading ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          Loading users...
                        </TableCell>
                      </TableRow>
                    ) : filteredUsers.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={6} className="text-center py-8">
                          {searchQuery || roleFilter !== "all" ? "No users match your filters" : "No users yet"}
                        </TableCell>
                      </TableRow>
                    ) : (
                      filteredUsers.map((user) => (
                        <TableRow key={user.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-muted">
                                {user.image ? (
                                  <img src={user.image} alt={user.name} className="h-full w-full object-cover" />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center bg-linear-to-br from-blue-500 to-purple-500 text-white text-xs font-medium">
                                    {user.name.charAt(0).toUpperCase()}
                                  </div>
                                )}
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-sm">{user.name}</p>
                                <p className="text-xs text-muted-foreground">{user.email}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1.5">
                              <Badge variant="outline" className={getRoleBadgeColor(user.role)}>
                                {getRoleLabel(user.role)}
                              </Badge>
                              {user.isActive === false && (
                                <Badge variant="outline" className="bg-gray-500/10 text-gray-400 border-gray-500/20">
                                  Inactive
                                </Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm">
                              {user.phone && (
                                <div className="flex items-center gap-1 text-muted-foreground">
                                  <Phone className="h-3 w-3" />
                                  {user.phone}
                                </div>
                              )}
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Mail className="h-3 w-3" />
                                {user.email}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {user.city && user.state ? `${user.city}, ${user.state}` : user.city || user.state || "N/A"}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {format(new Date(user.createdAt), "MMM d, yyyy")}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger>
                                <Button variant="ghost" size="icon" className="h-8 w-8">
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => handleEditUser(user)}>
                                  <Edit className="h-4 w-4 mr-2" />
                                  Edit
                                </DropdownMenuItem>
                                {user.isActive === false && user.id !== session?.user?.id && (
                                  <DropdownMenuItem onClick={() => handleToggleActive(user, true)}>
                                    <ShieldCheck className="h-4 w-4 mr-2" />
                                    Reactivate
                                  </DropdownMenuItem>
                                )}
                                {user.id !== session?.user?.id && (
                                  <DropdownMenuItem className="text-destructive" onClick={() => handleDeleteUser(user)}>
                                    <Trash2 className="h-4 w-4 mr-2" />
                                    Delete
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}

            {/* Employee Invites Table */}
            {activeTab === "invites" && (
              <Card className="overflow-hidden p-0">
                <div className="flex flex-col gap-3 border-b p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <h2 className="text-sm font-semibold">Employee Invites</h2>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {invitesLoading ? "Loading…" : `${invites.length} invites`}
                    </p>
                  </div>
                </div>

                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>User</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Role</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead>Invited By</TableHead>
                      <TableHead>Expires</TableHead>
                      <TableHead>Created</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invitesLoading ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          Loading invites...
                        </TableCell>
                      </TableRow>
                    ) : invites.length === 0 ? (
                      <TableRow>
                        <TableCell colSpan={8} className="text-center py-8">
                          No invites sent yet
                        </TableCell>
                      </TableRow>
                    ) : (
                      invites.map((invite) => (
                        <TableRow key={invite.id}>
                          <TableCell>
                            <div className="flex items-center gap-3">
                              <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-muted">
                                <div className="h-full w-full flex items-center justify-center bg-linear-to-br from-blue-500 to-purple-500 text-white text-xs font-medium">
                                  {((invite as any).name || invite.email.charAt(0)).charAt(0).toUpperCase()}
                                </div>
                              </div>
                              <div className="min-w-0">
                                <p className="font-medium text-sm">{(invite as any).name || 'Not provided'}</p>
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-2">
                              <Mail className="h-4 w-4 text-muted-foreground" />
                              <span className="text-sm">{invite.email}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant="outline" className={getRoleBadgeColor((invite as any).role || 'FRONT_DESK')}>
                              {getRoleLabel((invite as any).role || 'FRONT_DESK')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                invite.status === 'PENDING'
                                  ? 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
                                  : invite.status === 'ACCEPTED'
                                  ? 'bg-green-500/10 text-green-500 border-green-500/20'
                                  : invite.status === 'EXPIRED'
                                  ? 'bg-red-500/10 text-red-500 border-red-500/20'
                                  : 'bg-gray-500/10 text-gray-500 border-gray-500/20'
                              }
                            >
                              {invite.status}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {invite.invitedByUser?.name || 'Unknown'}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {format(new Date(invite.expiresAt), "MMM d, yyyy")}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="text-sm text-muted-foreground">
                              {format(new Date(invite.createdAt), "MMM d, yyyy")}
                            </div>
                          </TableCell>
                          <TableCell className="text-right">
                            <DropdownMenu>
                              <DropdownMenuTrigger>
                                <Button variant="ghost" size="icon" className="h-8 w-8" disabled={updatingInvite === invite.id}>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                {invite.status === 'PENDING' && (
                                  <>
                                    <DropdownMenuItem onClick={() => handleResendInvite(invite.id, invite.email)}>
                                      <Send className="h-4 w-4 mr-2" />
                                      Resend Invite
                                    </DropdownMenuItem>
                                    <DropdownMenuItem onClick={() => handleRevokeInvite(invite.id)} className="text-destructive">
                                      <Trash2 className="h-4 w-4 mr-2" />
                                      Revoke Invite
                                    </DropdownMenuItem>
                                  </>
                                )}
                                {invite.status === 'EXPIRED' && (
                                  <DropdownMenuItem onClick={() => handleResendInvite(invite.id, invite.email)}>
                                    <Send className="h-4 w-4 mr-2" />
                                    Resend Invite
                                  </DropdownMenuItem>
                                )}
                                {invite.status === 'REVOKED' && (
                                  <DropdownMenuItem onClick={() => handleResendInvite(invite.id, invite.email)}>
                                    <Send className="h-4 w-4 mr-2" />
                                    Resend Invite
                                  </DropdownMenuItem>
                                )}
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                        </TableRow>
                      ))
                    )}
                  </TableBody>
                </Table>
              </Card>
            )}
          </div>
        </SidebarInset>
      </SidebarProvider>

      <UserEditDialog
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        user={editingUser}
        onSubmit={handleUserUpdate}
        isLoading={isUpdating}
      />

      <UserCreateDialog
        open={isCreateDialogOpen}
        onOpenChange={setIsCreateDialogOpen}
        onSubmit={handleUserCreate}
        isLoading={isCreating}
      />

      <DeleteConfirmationDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        itemName={userToDelete?.name || ""}
        itemType="User"
        onConfirm={confirmDeleteUser}
        isLoading={isDeleting}
      />

      <UserPurgeDialog
        open={purgeDialogOpen}
        onOpenChange={setPurgeDialogOpen}
        user={userToPurge ? {
          id: userToPurge.id,
          name: userToPurge.name,
          email: userToPurge.email
        } : null}
        onDeactivate={() => handlePurgeAction('deactivate')}
        onPurge={(confirmEmail) => handlePurgeAction('purge', confirmEmail)}
        isLoading={isDeleting}
      />

      {/* Employee Invite Dialog */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Send Employee Invite</DialogTitle>
            <DialogDescription>
              Send an invite email to a new employee. They'll be able to set up their account and choose a password.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSendEmployeeInvite} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="invite-email">Employee Email</Label>
              <Input
                id="invite-email"
                type="email"
                placeholder="employee@example.com"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                required
              />
            </div>

            {inviteError && (
              <div className="flex items-center gap-2 p-3 bg-destructive/10 border border-destructive/20 rounded-lg">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <p className="text-sm text-destructive">{inviteError}</p>
              </div>
            )}

            {inviteSuccess && (
              <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                <CheckCircle className="h-4 w-4 text-green-500" />
                <p className="text-sm text-green-500">{inviteSuccess}</p>
              </div>
            )}

            {inviteLink && (
              <div className="space-y-2 p-4 bg-muted rounded-lg">
                <Label className="text-sm text-muted-foreground">Invite Link (for backup)</Label>
                <div className="flex gap-2">
                  <Input
                    value={inviteLink}
                    readOnly
                    className="text-sm"
                  />
                  <Button
                    type="button"
                    onClick={handleCopyInviteLink}
                    variant="outline"
                    size="icon"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  An email has been sent to {inviteEmail} with this invite link. The link expires in 7 days.
                </p>
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setInviteDialogOpen(false)
                  setInviteEmail('')
                  setInviteLink('')
                  setInviteError('')
                  setInviteSuccess('')
                }}
              >
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={inviteLoading}
              >
                {inviteLoading ? 'Sending...' : 'Send Invite'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title={alertTitle}
        description={alertDescription}
        type={alertType}
      />
    </div>
  )
}

export default UsersPage