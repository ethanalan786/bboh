"use client"

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { ChevronRight, Plus, Search } from 'lucide-react'
import { AppSidebar } from '@/components/app-sidebar'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

interface Member {
  id: string
  user: {
    id: string
    email: string
    name: string | null
    phone: string | null
    image: string | null
  }
  membership: {
    id: string
    membershipType: string
    membershipSubtype: string
    price: number
    durationDays: number
    isVIP: boolean
  }
  firstName: string
  lastName: string
  portraitPhoto?: string | null
  startDate: string
  endDate: string
  isActive: boolean
  email: string
  cellPhone?: string
  emergencyContactName?: string
  emergencyContactPhone?: string
  medicalConditions?: string
  trainerName?: string
  notes?: string
  sourcePromotion?: { id: string; name: string }
  involvementType?: { id: string; name: string }
  referredByMember?: {
    firstName: string
    lastName: string
    user: { email: string }
  }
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

const FILTERS = ['all', 'active', 'inactive'] as const
type Filter = (typeof FILTERS)[number]

const COLUMNS = 'md:grid-cols-[minmax(0,2fr)_minmax(0,1.3fr)_110px_90px_16px]'

const fullName = (m: Member) =>
  [m.firstName, m.lastName].filter(Boolean).join(' ') || m.user.name || 'Unnamed member'

const planName = (m: Member) =>
  m.membership?.membershipType.replace(/_/g, ' ').toLowerCase() ?? 'No plan'

const formatDate = (value: string, pattern = 'd MMM yyyy') =>
  value ? format(new Date(value), pattern) : '—'

function Avatar({ member, className }: { member: Member; className?: string }) {
  const photo = member.portraitPhoto || member.user.image
  const initials = fullName(member).split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase()

  return (
    <span className={cn('flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-full bg-muted text-xs font-medium text-muted-foreground', className)}>
      {photo ? <img src={photo} alt="" className="h-full w-full object-cover" /> : initials}
    </span>
  )
}

function Status({ active }: { active: boolean }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm">
      <span className={cn('h-1.5 w-1.5 rounded-full', active ? 'bg-emerald-500' : 'bg-muted-foreground/40')} />
      {active ? 'Active' : 'Inactive'}
    </span>
  )
}

function VipTag() {
  return <span className="shrink-0 rounded-full border px-2 text-[11px] font-normal text-muted-foreground">VIP</span>
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="border-t py-6">
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  )
}

function Detail({ label, value }: { label: string; value?: string | null }) {
  return (
    <div className="flex justify-between gap-6 py-1.5 text-sm">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 wrap-break-word text-right">{value || '—'}</dd>
    </div>
  )
}

export default function AdminMembersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [members, setMembers] = useState<Member[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [filter, setFilter] = useState<Filter>('all')
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  useEffect(() => {
    const fetchMembers = async () => {
      try {
        const response = await fetch('/api/members')
        if (response.ok) setMembers(await response.json())
      } catch (error) {
        console.error('Error fetching members:', error)
      } finally {
        setIsLoading(false)
      }
    }
    fetchMembers()
  }, [])

  const query = searchQuery.trim().toLowerCase()
  const filteredMembers = members.filter((member) => {
    if (filter !== 'all' && member.isActive !== (filter === 'active')) return false
    return [fullName(member), member.user.name, member.email, member.user.email, member.cellPhone, member.user.phone]
      .some((value) => value?.toLowerCase().includes(query))
  })

  const activeCount = members.filter((m) => m.isActive).length
  const counts: Record<Filter, number> = {
    all: members.length,
    active: activeCount,
    inactive: members.length - activeCount,
  }
  const stats = [
    { label: 'Total members', value: members.length },
    { label: 'Active members', value: activeCount },
    { label: 'Check-ins', value: members.reduce((sum, m) => sum + m.checkIns.length, 0) },
    { label: 'Smoothie orders', value: members.reduce((sum, m) => sum + m.smoothieOrders.length, 0) },
  ]

  if (status === "loading" || isLoading) {
    return (
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <div className="flex h-screen items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
          </div>
        </SidebarInset>
      </SidebarProvider>
    )
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/admin">Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>Members</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <div className="mx-auto w-full max-w-5xl px-5 py-8 sm:px-8 sm:py-10">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h1 className="text-3xl font-semibold tracking-tight">Members</h1>
              <p className="mt-2 text-sm text-muted-foreground">Manage members and their activity.</p>
            </div>
            <Button onClick={() => router.push('/dashboard/admin/members/add')}>
              <Plus className="mr-1.5 h-4 w-4" />
              New member
            </Button>
          </div>

          <dl className="mt-8 grid grid-cols-2 gap-px overflow-hidden rounded-lg border bg-border md:grid-cols-4">
            {stats.map((stat) => (
              <div key={stat.label} className="bg-background p-4">
                <dt className="text-xs text-muted-foreground">{stat.label}</dt>
                <dd className="mt-1 text-2xl font-semibold tabular-nums tracking-tight">{stat.value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-8 flex flex-col-reverse gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex gap-1" role="group" aria-label="Filter by status">
              {FILTERS.map((key) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setFilter(key)}
                  aria-pressed={filter === key}
                  className={cn(
                    'rounded-md px-3 py-1.5 text-sm capitalize transition-colors',
                    filter === key ? 'bg-muted font-medium' : 'text-muted-foreground hover:text-foreground'
                  )}
                >
                  {key}
                  <span className="ml-1.5 text-xs tabular-nums text-muted-foreground">{counts[key]}</span>
                </button>
              ))}
            </div>
            <div className="relative sm:w-72">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                aria-label="Search members"
                placeholder="Search name, email or phone"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9 shadow-none"
              />
            </div>
          </div>

          <div className="mt-4 border-t">
            <div className={cn('hidden gap-4 border-b px-2 py-2.5 text-xs text-muted-foreground md:grid', COLUMNS)}>
              <span>Member</span>
              <span>Plan</span>
              <span>Status</span>
              <span>Check-ins</span>
            </div>

            {filteredMembers.length === 0 ? (
              <p className="py-16 text-center text-sm text-muted-foreground">
                {members.length === 0 ? 'No members yet' : 'No members match your search or filter'}
              </p>
            ) : (
              <ul className="divide-y border-b">
                {filteredMembers.map((member) => (
                  <li key={member.id}>
                    <button
                      type="button"
                      onClick={() => setSelectedMember(member)}
                      className={cn('grid w-full grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-2 py-3.5 text-left transition-colors hover:bg-muted/50', COLUMNS)}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <Avatar member={member} />
                        <span className="min-w-0">
                          <span className="flex items-center gap-2 text-sm font-medium">
                            <span className="truncate">{fullName(member)}</span>
                            {member.membership?.isVIP && <VipTag />}
                          </span>
                          <span className="block truncate text-xs text-muted-foreground">{member.email || member.user.email}</span>
                        </span>
                      </span>
                      <span className="hidden min-w-0 md:block">
                        <span className="block truncate text-sm capitalize">{planName(member)}</span>
                        <span className="block text-xs text-muted-foreground">Ends {formatDate(member.endDate)}</span>
                      </span>
                      <Status active={member.isActive} />
                      <span className="hidden text-sm tabular-nums md:block">{member.checkIns.length}</span>
                      <ChevronRight className="hidden h-4 w-4 text-muted-foreground md:block" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        <Sheet open={selectedMember !== null} onOpenChange={(open) => !open && setSelectedMember(null)}>
          <SheetContent className="w-full overflow-y-auto p-6 sm:max-w-md">
            {selectedMember && (
              <>
                <SheetHeader className="mb-6 space-y-3 p-0 text-left">
                  <Avatar member={selectedMember} className="h-16 w-16 text-base" />
                  <div>
                    <SheetTitle className="flex items-center gap-2">
                      {fullName(selectedMember)}
                      {selectedMember.membership?.isVIP && <VipTag />}
                    </SheetTitle>
                    <SheetDescription className="break-all">{selectedMember.email || selectedMember.user.email}</SheetDescription>
                  </div>
                  <Status active={selectedMember.isActive} />
                </SheetHeader>

                {selectedMember.medicalConditions && (
                  <div className="mb-6 rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-sm">
                    <p className="font-medium">Medical conditions</p>
                    <p className="mt-1">{selectedMember.medicalConditions}</p>
                  </div>
                )}

                <Block title="Membership">
                  <dl>
                    <Detail label="Plan" value={planName(selectedMember).replace(/\b\w/g, (c) => c.toUpperCase())} />
                    <Detail label="Started" value={formatDate(selectedMember.startDate)} />
                    <Detail label="Ends" value={formatDate(selectedMember.endDate)} />
                    <Detail label="Trainer" value={selectedMember.trainerName} />
                  </dl>
                </Block>

                <Block title="Contact">
                  <dl>
                    <Detail label="Phone" value={selectedMember.cellPhone || selectedMember.user.phone} />
                    <Detail label="Emergency contact" value={selectedMember.emergencyContactName} />
                    <Detail label="Emergency phone" value={selectedMember.emergencyContactPhone} />
                  </dl>
                </Block>

                {(selectedMember.sourcePromotion || selectedMember.involvementType || selectedMember.referredByMember) && (
                  <Block title="Marketing">
                    <dl>
                      <Detail label="Source" value={selectedMember.sourcePromotion?.name} />
                      <Detail label="Involvement" value={selectedMember.involvementType?.name} />
                      <Detail
                        label="Referred by"
                        value={selectedMember.referredByMember &&
                          `${selectedMember.referredByMember.firstName} ${selectedMember.referredByMember.lastName} (${selectedMember.referredByMember.user.email})`}
                      />
                    </dl>
                  </Block>
                )}

                {selectedMember.notes && (
                  <Block title="Notes">
                    <p className="whitespace-pre-wrap text-sm">{selectedMember.notes}</p>
                  </Block>
                )}

                <Block title={`Check-ins (${selectedMember.checkIns.length})`}>
                  {selectedMember.checkIns.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No check-ins recorded</p>
                  ) : (
                    <ul className="divide-y">
                      {selectedMember.checkIns.map((checkIn) => (
                        <li key={checkIn.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                          <div>
                            <p>{formatDate(checkIn.checkInTime, 'd MMM yyyy, p')}</p>
                            <p className="text-xs text-muted-foreground">{checkIn.location === 'main' ? 'Main Gym' : 'Fort George'}</p>
                          </div>
                          <span className="text-xs text-muted-foreground">{checkIn.checkOutTime ? 'Completed' : 'Active'}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Block>

                <Block title={`Smoothie orders (${selectedMember.smoothieOrders.length})`}>
                  {selectedMember.smoothieOrders.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No orders placed</p>
                  ) : (
                    <ul className="divide-y">
                      {selectedMember.smoothieOrders.map((order) => (
                        <li key={order.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                          <div className="min-w-0">
                            <p>{order.recipeName}</p>
                            <p className="text-xs text-muted-foreground">
                              Qty {order.quantity} · ${order.price} · {formatDate(order.orderDate, 'd MMM yyyy, p')}
                            </p>
                          </div>
                          <span className="text-xs capitalize text-muted-foreground">{order.status.toLowerCase()}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </Block>
              </>
            )}
          </SheetContent>
        </Sheet>
      </SidebarInset>
    </SidebarProvider>
  )
}