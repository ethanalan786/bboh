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
import { Users, Mail, Phone, Calendar, Clock, MapPin, Coffee, Search } from 'lucide-react'
import { Input } from '@/components/ui/input'

interface Member {
  id: string
  user: {
    id: string
    email: string
    name: string | null
    phone: string | null
  }
  membership: {
    id: string
    membershipType: string
    membershipSubtype: string
    price: number
    durationDays: number
    isVIP: boolean
  }
  startDate: string
  endDate: string
  isActive: boolean
  emergencyContact?: string
  emergencyPhone?: string
  medicalConditions?: string
  trainerName?: string
  notes?: string
  checkIns: {
    id: string
    checkInTime: string
    checkOutTime: string | null
    location: string
  }[]
  smoothieOrders: {
    id: string
    recipeName: string
    quantity: number
    price: number
    orderDate: string
    status: string
  }[]
}

export default function AdminMembersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [members, setMembers] = useState<Member[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  useEffect(() => {
    fetchMembers()
  }, [])

  const fetchMembers = async () => {
    try {
      const response = await fetch('/api/members')
      if (response.ok) {
        const data = await response.json()
        setMembers(data)
      }
    } catch (error) {
      console.error('Error fetching members:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const filteredMembers = members.filter(member => {
    const query = searchQuery.toLowerCase()
    return (
      member.user.name?.toLowerCase().includes(query) ||
      member.user.email.toLowerCase().includes(query) ||
      member.user.phone?.toLowerCase().includes(query)
    )
  })

  const totalCheckIns = members.reduce((sum, m) => sum + m.checkIns.length, 0)
  const totalOrders = members.reduce((sum, m) => sum + m.smoothieOrders.length, 0)
  const activeMembers = members.filter(m => m.isActive).length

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
                  <BreadcrumbPage>Members</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-5 px-4 sm:gap-6 sm:px-6 pt-5">
          <div>
            <h1 className="text-2xl font-bold text-foreground mb-1">All Members</h1>
            <p className="text-sm text-muted-foreground">View and manage gym members and their activity</p>
          </div>

          {/* Stats */}
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Members</CardTitle>
                <Users className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{members.length}</div>
                <p className="text-xs text-muted-foreground">{activeMembers} active</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Check-ins</CardTitle>
                <Clock className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalCheckIns}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Smoothie Orders</CardTitle>
                <Coffee className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalOrders}</div>
                <p className="text-xs text-muted-foreground">All time</p>
              </CardContent>
            </Card>
          </div>

          {/* Search */}
          <div className="flex items-center gap-2">
            <div className="relative flex-1 max-w-sm">
              <Search className="absolute left-2 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search by name, email, or phone..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-8"
              />
            </div>
          </div>

          {/* Members Table */}
          <Card>
            <CardHeader>
              <CardTitle>Member List</CardTitle>
              <CardDescription>All gym members with their memberships and activity</CardDescription>
            </CardHeader>
            <CardContent>
              {filteredMembers.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-8 h-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-sm text-muted-foreground">
                    {members.length === 0 ? 'No members found' : 'No members match your search'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Member</TableHead>
                        <TableHead>Membership</TableHead>
                        <TableHead>Duration</TableHead>
                        <TableHead>Check-ins</TableHead>
                        <TableHead>Orders</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredMembers.map(member => (
                        <TableRow 
                          key={member.id} 
                          className="cursor-pointer hover:bg-muted/50"
                          onClick={() => setSelectedMember(member)}
                        >
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium">{member.user.name || 'N/A'}</div>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                <Mail className="w-3 h-3" />
                                {member.user.email}
                              </div>
                              {member.user.phone && (
                                <div className="flex items-center gap-1 text-xs text-muted-foreground">
                                  <Phone className="w-3 h-3" />
                                  {member.user.phone}
                                </div>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1">
                              <div className="font-medium text-sm">
                                {member.membership.membershipType.replace(/_/g, ' ')}
                              </div>
                              {member.membership.isVIP && (
                                <Badge variant="secondary" className="text-xs">VIP</Badge>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="space-y-1 text-sm">
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Calendar className="w-3 h-3" />
                                {new Date(member.startDate).toLocaleDateString()}
                              </div>
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <Calendar className="w-3 h-3" />
                                {new Date(member.endDate).toLocaleDateString()}
                              </div>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Clock className="w-4 h-4 text-muted-foreground" />
                              <span className="font-medium">{member.checkIns.length}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Coffee className="w-4 h-4 text-muted-foreground" />
                              <span className="font-medium">{member.smoothieOrders.length}</span>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Badge variant={member.isActive ? 'default' : 'secondary'}>
                              {member.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Member Details */}
          {selectedMember && (
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{selectedMember.user.name}</CardTitle>
                    <CardDescription>Member details and activity</CardDescription>
                  </div>
                  <Button variant="outline" onClick={() => setSelectedMember(null)}>
                    Close
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Personal Info */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="font-semibold mb-2">Contact Information</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        {selectedMember.user.email}
                      </div>
                      {selectedMember.user.phone && (
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-muted-foreground" />
                          {selectedMember.user.phone}
                        </div>
                      )}
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Emergency Contact</h3>
                    <div className="space-y-2 text-sm">
                      {selectedMember.emergencyContact && (
                        <div>{selectedMember.emergencyContact}</div>
                      )}
                      {selectedMember.emergencyPhone && (
                        <div>{selectedMember.emergencyPhone}</div>
                      )}
                      {!selectedMember.emergencyContact && !selectedMember.emergencyPhone && (
                        <span className="text-muted-foreground">Not provided</span>
                      )}
                    </div>
                  </div>
                </div>

                {selectedMember.medicalConditions && (
                  <div>
                    <h3 className="font-semibold mb-2">Medical Conditions</h3>
                    <p className="text-sm text-muted-foreground">{selectedMember.medicalConditions}</p>
                  </div>
                )}

                {selectedMember.trainerName && (
                  <div>
                    <h3 className="font-semibold mb-2">Assigned Trainer</h3>
                    <p className="text-sm">{selectedMember.trainerName}</p>
                  </div>
                )}

                {/* Check-in History */}
                <div>
                  <h3 className="font-semibold mb-3">Check-in History ({selectedMember.checkIns.length})</h3>
                  {selectedMember.checkIns.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No check-ins recorded</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedMember.checkIns.map(checkIn => (
                        <div key={checkIn.id} className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                          <div className="flex items-center gap-3">
                            <Clock className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <div className="font-medium">
                                {new Date(checkIn.checkInTime).toLocaleString()}
                              </div>
                              <div className="flex items-center gap-1 text-muted-foreground">
                                <MapPin className="w-3 h-3" />
                                {checkIn.location === 'main' ? 'Main Gym' : 'Fort George'}
                              </div>
                            </div>
                          </div>
                          <Badge variant={checkIn.checkOutTime ? 'secondary' : 'default'}>
                            {checkIn.checkOutTime ? 'Completed' : 'Active'}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Smoothie Orders */}
                <div>
                  <h3 className="font-semibold mb-3">Smoothie Orders ({selectedMember.smoothieOrders.length})</h3>
                  {selectedMember.smoothieOrders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No orders placed</p>
                  ) : (
                    <div className="space-y-2">
                      {selectedMember.smoothieOrders.map(order => (
                        <div key={order.id} className="flex items-center justify-between p-3 bg-muted rounded-lg text-sm">
                          <div className="flex items-center gap-3">
                            <Coffee className="w-4 h-4 text-muted-foreground" />
                            <div>
                              <div className="font-medium">{order.recipeName}</div>
                              <div className="text-muted-foreground">
                                Qty: {order.quantity} • ${order.price}
                              </div>
                              <div className="text-xs text-muted-foreground">
                                {new Date(order.orderDate).toLocaleString()}
                              </div>
                            </div>
                          </div>
                          <Badge variant={
                            order.status === 'COMPLETED' ? 'default' :
                            order.status === 'PENDING' ? 'secondary' :
                            'outline'
                          }>
                            {order.status}
                          </Badge>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
