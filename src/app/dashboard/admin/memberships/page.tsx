"use client"

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AppSidebar } from '@/components/app-sidebar'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/textarea'
import { Switch } from '@/components/ui/switch'
import { Users, Mail, Calendar, DollarSign, Clock, MoreVertical, Trash2, Edit } from 'lucide-react'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'

interface Member {
  id: string
  user: {
    id: string
    email: string
    name: string | null
    phone: string | null
  }
  startDate: string
  endDate: string
  isActive: boolean
}

interface Membership {
  id: string
  membershipType: string
  membershipSubtype: string
  price: number
  registrationFee: number
  groupSize: number
  groupDiscount: number
  finalPrice: number
  durationDays: number
  isVIP: boolean
  includesElectro: boolean
  includesTrainerWaiver: boolean
  notes?: string
  isActive: boolean
  createdAt: string
  members: Member[]
}

export default function AdminMembershipsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  // Edit dialog state
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false)
  const [selectedMembership, setSelectedMembership] = useState<Membership | null>(null)
  const [editNotes, setEditNotes] = useState('')
  const [editIsActive, setEditIsActive] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  useEffect(() => {
    fetchMemberships()
  }, [])

  const fetchMemberships = async () => {
    try {
      const response = await fetch('/api/memberships')
      if (response.ok) {
        const data = await response.json()
        setMemberships(data)
      }
    } catch (error) {
      console.error('Error fetching memberships:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleEditMembership = (membership: Membership) => {
    setSelectedMembership(membership)
    setEditNotes(membership.notes || '')
    setEditIsActive(membership.isActive)
    setIsEditDialogOpen(true)
  }

  const handleSaveMembership = async () => {
    if (!selectedMembership) return
    
    setIsSaving(true)
    try {
      const response = await fetch(`/api/memberships/${selectedMembership.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          notes: editNotes,
          isActive: editIsActive
        })
      })

      if (response.ok) {
        setIsEditDialogOpen(false)
        fetchMemberships()
      } else {
        alert('Failed to update membership')
      }
    } catch (error) {
      console.error('Error updating membership:', error)
      alert('Failed to update membership')
    } finally {
      setIsSaving(false)
    }
  }

  const handleDeleteMembership = async (id: string) => {
    if (!confirm('Are you sure you want to delete this membership?')) return
    
    try {
      const response = await fetch(`/api/memberships/${id}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        fetchMemberships()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete membership')
      }
    } catch (error) {
      console.error('Error deleting membership:', error)
      alert('Failed to delete membership')
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex h-screen items-center justify-center">
            <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/admin">Dashboard</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/admin/memberships">Memberships</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>All Memberships</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-5 px-4 sm:gap-6 sm:px-6 pt-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-1">All Memberships</h1>
            <p className="text-sm text-muted-foreground">View and manage all gym memberships</p>
          </div>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Type</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Members</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {memberships.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8">
                      <div className="flex flex-col items-center gap-2">
                        <Users className="w-8 h-8 text-muted-foreground" />
                        <p className="text-sm text-muted-foreground">No memberships found</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : (
                  memberships.map(membership => (
                    <TableRow key={membership.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">
                            {membership.membershipType.replace(/_/g, ' ')}
                          </span>
                          {membership.isVIP && <Badge variant="secondary">VIP</Badge>}
                          {membership.includesElectro && <Badge variant="secondary">Electro</Badge>}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <DollarSign className="w-4 h-4" />
                          {membership.finalPrice}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {membership.durationDays} days
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Users className="w-4 h-4" />
                          {membership.members.length} / {membership.groupSize}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant={membership.isActive ? 'default' : 'secondary'}>
                          {membership.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {new Date(membership.createdAt).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="w-4 h-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleEditMembership(membership)}>
                              <Edit className="w-4 h-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem 
                              onClick={() => handleDeleteMembership(membership.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="w-4 h-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>

          {/* Members details for selected membership */}
          {selectedMembership && selectedMembership.members.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Members - {selectedMembership.membershipType.replace(/_/g, ' ')}</CardTitle>
                <CardDescription>Current members in this membership</CardDescription>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Name</TableHead>
                      <TableHead>Email</TableHead>
                      <TableHead>Phone</TableHead>
                      <TableHead>Start Date</TableHead>
                      <TableHead>End Date</TableHead>
                      <TableHead>Status</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {selectedMembership.members.map(member => (
                      <TableRow key={member.id}>
                        <TableCell>{member.user.name || 'N/A'}</TableCell>
                        <TableCell>{member.user.email}</TableCell>
                        <TableCell>{member.user.phone || 'N/A'}</TableCell>
                        <TableCell>{new Date(member.startDate).toLocaleDateString()}</TableCell>
                        <TableCell>{new Date(member.endDate).toLocaleDateString()}</TableCell>
                        <TableCell>
                          <Badge variant={member.isActive ? 'default' : 'secondary'}>
                            {member.isActive ? 'Active' : 'Inactive'}
                          </Badge>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          )}
        </div>
      </SidebarInset>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Membership</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-medium">Active Status</span>
              <Switch
                checked={editIsActive}
                onCheckedChange={setEditIsActive}
              />
            </div>
            <div>
              <label className="text-sm font-medium">Notes</label>
              <Textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                placeholder="Add notes..."
                className="mt-2"
              />
            </div>
            <Button onClick={handleSaveMembership} disabled={isSaving} className="w-full">
              {isSaving ? 'Saving...' : 'Save Changes'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  )
}
