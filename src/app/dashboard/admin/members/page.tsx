"use client"

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { format } from 'date-fns'
import { ChevronRight, Plus, Search, ShoppingCart, Loader2 } from 'lucide-react'
import { AppSidebar } from '@/components/app-sidebar'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Separator } from '@/components/ui/separator'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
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

interface Recipe {
  id: string
  name: string
  sku: string
  sellingPrice: number
  description: string | null
}

interface Product {
  id: string
  name: string
  sku: string
  sellingPrice: number | null
  stock: number
}

interface PaymentMethod {
  id: string
  name: string
  isActive: boolean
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
  
  // Sale dialog state
  const [isSaleDialogOpen, setIsSaleDialogOpen] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethod[]>([])
  const [saleItems, setSaleItems] = useState<{ productId: string; quantity: number; unitPrice: number; lineTotal: number; type: 'product' | 'recipe'; name: string }[]>([])
  const [selectedItem, setSelectedItem] = useState('')
  const [itemQuantity, setItemQuantity] = useState(1)
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('')
  const [isRecordingSale, setIsRecordingSale] = useState(false)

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

  useEffect(() => {
    const fetchSaleItems = async () => {
      try {
        const [productsRes, recipesRes, paymentRes] = await Promise.all([
          fetch('/api/products'),
          fetch('/api/recipes/public'),
          fetch('/api/payment-methods')
        ])
        if (productsRes.ok) {
          const data = await productsRes.json()
          setProducts(data.products || [])
        }
        if (recipesRes.ok) setRecipes(await recipesRes.json())
        if (paymentRes.ok) {
          const data = await paymentRes.json()
          setPaymentMethods(data.paymentMethods || [])
        }
      } catch (error) {
        console.error('Error fetching sale items:', error)
      }
    }
    fetchSaleItems()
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

  const handleAddSaleItem = () => {
    if (!selectedItem || itemQuantity < 1) return

    const product = products.find(p => p.id === selectedItem)
    const recipe = recipes.find(r => r.id === selectedItem)

    if (!product && !recipe) return

    const item = product || recipe
    const price = product?.sellingPrice || recipe?.sellingPrice || 0

    setSaleItems([
      ...saleItems,
      {
        productId: selectedItem,
        quantity: itemQuantity,
        unitPrice: price,
        lineTotal: price * itemQuantity,
        type: product ? 'product' : 'recipe',
        name: item.name
      }
    ])
    setSelectedItem('')
    setItemQuantity(1)
  }

  const handleRemoveSaleItem = (index: number) => {
    setSaleItems(saleItems.filter((_, i) => i !== index))
  }

  const handleRecordSale = async () => {
    if (!selectedMember || saleItems.length === 0) return

    setIsRecordingSale(true)
    try {
      // Separate products and smoothies
      const productItems = saleItems.filter(item => item.type === 'product')
      const smoothieItems = saleItems.filter(item => item.type === 'recipe')

      const promises = []

      // Record product sales
      if (productItems.length > 0) {
        promises.push(
          fetch('/api/sales', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: productItems.map(item => ({
                productId: item.productId,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                lineTotal: item.lineTotal
              })),
              customerId: selectedMember.user.id,
              paymentMethodId: selectedPaymentMethod || null,
              totalAmount: productItems.reduce((sum, item) => sum + item.lineTotal, 0)
            })
          })
        )
      }

      // Record smoothie orders
      for (const smoothie of smoothieItems) {
        promises.push(
          fetch('/api/members/smoothie-orders', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              recipeId: smoothie.productId,
              recipeName: smoothie.name,
              quantity: smoothie.quantity,
              price: smoothie.lineTotal,
              memberId: selectedMember.id
            })
          })
        )
      }

      const results = await Promise.all(promises)
      const allSuccess = results.every(r => r.ok)

      if (allSuccess) {
        alert('Sale recorded successfully!')
        setIsSaleDialogOpen(false)
        setSaleItems([])
        setSelectedPaymentMethod('')
        // Refresh members to show updated data
        const membersRes = await fetch('/api/members')
        if (membersRes.ok) setMembers(await membersRes.json())
      } else {
        const errors = await Promise.all(
          results.filter(r => !r.ok).map(async r => {
            try {
              const err = await r.json()
              return err.error || 'Failed'
            } catch {
              return 'Failed'
            }
          })
        )
        alert(errors.join(', ') || 'Failed to record sale')
      }
    } catch (error) {
      console.error('Error recording sale:', error)
      alert('Failed to record sale')
    } finally {
      setIsRecordingSale(false)
    }
  }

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
                    <Detail label="Key FOB/Token" value={selectedMember.keyFoBOrToken} />
                  </dl>
                </Block>

                <Block title="Personal Details">
                  <dl>
                    <Detail label="Date of birth" value={selectedMember.dateOfBirth ? formatDate(selectedMember.dateOfBirth) : undefined} />
                    <Detail label="Gender" value={selectedMember.gender} />
                    <Detail label="Occupation" value={selectedMember.occupation} />
                    <Detail label="Organization" value={selectedMember.organization} />
                  </dl>
                </Block>

                <Block title="Contact">
                  <dl>
                    <Detail label="Cell phone" value={selectedMember.cellPhone || selectedMember.user.phone} />
                    <Detail label="Work phone" value={selectedMember.workPhone} />
                    <Detail label="Club" value={selectedMember.club} />
                  </dl>
                </Block>

                <Block title="Address">
                  <dl>
                    <Detail label="Street" value={selectedMember.street} />
                    <Detail label="City" value={selectedMember.city} />
                    <Detail label="Suburb" value={selectedMember.suburb} />
                    <Detail label="Postal code" value={selectedMember.postalCode} />
                  </dl>
                </Block>

                <Block title="Emergency Contact">
                  <dl>
                    <Detail label="Contact name" value={selectedMember.emergencyContactName} />
                    <Detail label="Relationship" value={selectedMember.emergencyContactRelationship} />
                    <Detail label="Phone" value={selectedMember.emergencyContactPhone} />
                    <Detail label="Email" value={selectedMember.emergencyContactEmail} />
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

                <div className="pt-4">
                  <Dialog open={isSaleDialogOpen} onOpenChange={(open) => {
                    setIsSaleDialogOpen(open)
                    if (!open) {
                      setSaleItems([])
                      setSelectedItem('')
                      setItemQuantity(1)
                      setSelectedPaymentMethod('')
                    }
                  }}>
                    <DialogTrigger asChild>
                      <Button className="w-full">
                        <ShoppingCart className="mr-2 h-4 w-4" />
                        Record Sale
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
                      <DialogHeader>
                        <DialogTitle>Record Sale for {fullName(selectedMember)}</DialogTitle>
                      </DialogHeader>
                      <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label>Add Item</Label>
                            <Select value={selectedItem} onValueChange={setSelectedItem}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select product or smoothie" />
                              </SelectTrigger>
                              <SelectContent>
                                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Products</div>
                                {products.map(product => (
                                  <SelectItem key={product.id} value={product.id}>
                                    {product.name} - ${product.sellingPrice} (Stock: {product.stock})
                                  </SelectItem>
                                ))}
                                <div className="px-2 py-1.5 text-xs font-semibold text-muted-foreground">Smoothies</div>
                                {recipes.map(recipe => (
                                  <SelectItem key={recipe.id} value={recipe.id}>
                                    {recipe.name} - ${recipe.sellingPrice}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                          <div>
                            <Label>Quantity</Label>
                            <Input
                              type="number"
                              min="1"
                              value={itemQuantity}
                              onChange={(e) => setItemQuantity(parseInt(e.target.value) || 1)}
                            />
                          </div>
                        </div>
                        <Button onClick={handleAddSaleItem} disabled={!selectedItem} className="w-full">
                          Add to Order
                        </Button>

                        {saleItems.some(item => item.type === 'product') && (
                          <div>
                            <Label>Payment Method (for products)</Label>
                            <Select value={selectedPaymentMethod} onValueChange={setSelectedPaymentMethod}>
                              <SelectTrigger>
                                <SelectValue placeholder="Select payment method" />
                              </SelectTrigger>
                              <SelectContent>
                                {paymentMethods.map(pm => (
                                  <SelectItem key={pm.id} value={pm.id}>
                                    {pm.name}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                          </div>
                        )}

                        {saleItems.length > 0 && (
                          <div className="border rounded-lg p-4 space-y-2">
                            <h3 className="font-semibold">Order Items</h3>
                            {saleItems.map((item, index) => (
                              <div key={index} className="flex items-center justify-between gap-2 text-sm">
                                <div className="flex-1">
                                  <span className="font-medium">{item.name}</span>
                                  <span className="text-muted-foreground ml-2">
                                    Qty: {item.quantity} × ${item.unitPrice}
                                  </span>
                                </div>
                                <span className="font-medium">${item.lineTotal.toFixed(2)}</span>
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => handleRemoveSaleItem(index)}
                                >
                                  Remove
                                </Button>
                              </div>
                            ))}
                            <div className="pt-2 border-t flex justify-between font-semibold">
                              <span>Total</span>
                              <span>${saleItems.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2)}</span>
                            </div>
                          </div>
                        )}

                        <Button
                          onClick={handleRecordSale}
                          disabled={saleItems.length === 0 || isRecordingSale || (saleItems.some(item => item.type === 'product') && !selectedPaymentMethod)}
                          className="w-full"
                        >
                          {isRecordingSale ? (
                            <>
                              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                              Recording...
                            </>
                          ) : (
                            'Record Sale'
                          )}
                        </Button>
                      </div>
                    </DialogContent>
                  </Dialog>
                </div>
              </>
            )}
          </SheetContent>
        </Sheet>
      </SidebarInset>
    </SidebarProvider>
  )
}