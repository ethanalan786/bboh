"use client"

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
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Search, RefreshCw, Users, UserCheck, UserX, Plus } from "lucide-react"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useEffect, useState } from "react"
import { toast, Toaster } from "@/components/ui/toast"

interface Customer {
  id: string
  firstName: string
  lastName: string
  email?: string
  phone?: string
  address?: string
  city?: string
  state?: string
  zipCode?: string
  squareCustomerId?: string
  notes?: string
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

interface Stats {
  totalCustomers: number
  syncedCustomers: number
  unsyncedCustomers: number
}

const currency = (n: number) =>
  `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function StatCell({
  icon: Icon,
  label,
  value,
  tone = "default",
}: {
  icon: React.ElementType
  label: string
  value: string
  tone?: "default" | "warning" | "positive"
}) {
  const toneClasses =
    tone === "warning"
      ? "text-amber-400"
      : tone === "positive"
      ? "text-emerald-400"
      : "text-muted-foreground"

  return (
    <div className="flex items-center gap-3 px-4 py-4 sm:px-5">
      <Icon className={`h-4 w-4 shrink-0 ${toneClasses}`} />
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="text-base font-semibold tabular-nums truncate">{value}</p>
      </div>
    </div>
  )
}

export default function BistroCustomersPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role");
    }
  }, [status, session, router]);

  const [customers, setCustomers] = useState<Customer[]>([])
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([])
  const [stats, setStats] = useState<Stats>({
    totalCustomers: 0,
    syncedCustomers: 0,
    unsyncedCustomers: 0,
  })
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [syncFilter, setSyncFilter] = useState<"all" | "synced" | "unsynced">("all")
  const [addCustomerSheetOpen, setAddCustomerSheetOpen] = useState(false)
  const [newCustomer, setNewCustomer] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    address: "",
    city: "",
    state: "",
    zipCode: "",
    notes: "",
  })
  const [savingCustomer, setSavingCustomer] = useState(false)

  const fetchCustomers = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/bistro/customers`)
      const data = await response.json()

      if (response.ok) {
        setCustomers(data || [])
        setFilteredCustomers(data || [])
        setStats({
          totalCustomers: data?.length || 0,
          syncedCustomers: data?.filter((c: Customer) => c.squareCustomerId).length || 0,
          unsyncedCustomers: data?.filter((c: Customer) => !c.squareCustomerId).length || 0,
        })
      } else {
        console.error("API Error:", data)
      }
    } catch (error) {
      console.error("Error fetching customers:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCustomers()
  }, [])

  // Apply filters
  useEffect(() => {
    let filtered = [...customers]

    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (c) =>
          (c.firstName?.toLowerCase() || "").includes(query) ||
          (c.lastName?.toLowerCase() || "").includes(query) ||
          (c.email?.toLowerCase() || "").includes(query) ||
          (c.phone?.toLowerCase() || "").includes(query)
      )
    }

    if (syncFilter === "synced") {
      filtered = filtered.filter((c) => c.squareCustomerId)
    } else if (syncFilter === "unsynced") {
      filtered = filtered.filter((c) => !c.squareCustomerId)
    }

    setFilteredCustomers(filtered)
  }, [searchQuery, syncFilter, customers])

  const handleDeleteCustomer = async (customerId: string) => {
    if (!confirm("Are you sure you want to delete this customer?")) {
      return
    }

    try {
      const response = await fetch(`/api/bistro/customers/${customerId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete customer")
      }

      toast.add({ title: "Customer deleted successfully", type: "success" })
      fetchCustomers()
    } catch (error) {
      console.error("Error deleting customer:", error)
      toast.add({ title: "Failed to delete customer", type: "error" })
    }
  }

  const handleAddCustomer = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newCustomer.firstName || !newCustomer.lastName) {
      toast.add({ title: "Please fill in at least first and last name", type: "error" })
      return
    }

    setSavingCustomer(true)
    try {
      const response = await fetch('/api/bistro/customers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          firstName: newCustomer.firstName,
          lastName: newCustomer.lastName,
          email: newCustomer.email || null,
          phone: newCustomer.phone || null,
          address: newCustomer.address || null,
          city: newCustomer.city || null,
          state: newCustomer.state || null,
          zipCode: newCustomer.zipCode || null,
          notes: newCustomer.notes || null,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to create customer")
      }

      toast.add({ title: "Customer added successfully", type: "success" })
      setAddCustomerSheetOpen(false)
      setNewCustomer({
        firstName: "",
        lastName: "",
        email: "",
        phone: "",
        address: "",
        city: "",
        state: "",
        zipCode: "",
        notes: "",
      })
      fetchCustomers()
    } catch (error) {
      console.error("Error creating customer:", error)
      toast.add({ title: "Failed to create customer", type: "error" })
    } finally {
      setSavingCustomer(false)
    }
  }

  return (
    <div className="font-archivo">
      <Toaster />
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
                    <BreadcrumbLink href="/dashboard/admin">Burn Box Bistro</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Customers</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
          </header>

          <div className="flex flex-1 flex-col gap-4 p-4 pt-0">
            {/* Page Header */}
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-bold">Customers</h1>
                <p className="text-sm text-muted-foreground">Manage bistro customer information and Square sync status</p>
              </div>
              <div className="flex gap-2">
                <Button onClick={() => setAddCustomerSheetOpen(true)}>
                  <Plus className="h-4 w-4 mr-2" />
                  Add Customer
                </Button>
                <Button variant="outline" size="icon" onClick={fetchCustomers} disabled={loading}>
                  <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                </Button>
              </div>
            </div>

            {/* Stats Strip */}
            <Card className="grid grid-cols-2 divide-x divide-y divide-border p-0 sm:grid-cols-3 lg:divide-y-0">
              <StatCell icon={Users} label="Total Customers" value={loading ? "—" : String(stats.totalCustomers)} />
              <StatCell icon={UserCheck} label="Synced with Square" value={loading ? "—" : String(stats.syncedCustomers)} tone="positive" />
              <StatCell icon={UserX} label="Not Synced" value={loading ? "—" : String(stats.unsyncedCustomers)} tone="warning" />
            </Card>

            {/* Filters */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  placeholder="Search customers..."
                  className="pl-9"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
              <div className="flex gap-2">
                <Button
                  variant={syncFilter === "all" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSyncFilter("all")}
                >
                  All
                </Button>
                <Button
                  variant={syncFilter === "synced" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSyncFilter("synced")}
                >
                  Synced
                </Button>
                <Button
                  variant={syncFilter === "unsynced" ? "default" : "outline"}
                  size="sm"
                  onClick={() => setSyncFilter("unsynced")}
                >
                  Not Synced
                </Button>
              </div>
            </div>

            {/* Customers Table */}
            <Card className="overflow-hidden p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead>Email</TableHead>
                    <TableHead>Phone</TableHead>
                    <TableHead>Location</TableHead>
                    <TableHead>Square Sync</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        Loading customers...
                      </TableCell>
                    </TableRow>
                  ) : filteredCustomers.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8">
                        No customers found
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredCustomers.map((customer) => (
                      <TableRow key={customer.id}>
                        <TableCell className="font-medium">
                          {customer.firstName} {customer.lastName}
                        </TableCell>
                        <TableCell>{customer.email || "-"}</TableCell>
                        <TableCell>{customer.phone || "-"}</TableCell>
                        <TableCell>
                          {[customer.city, customer.state].filter(Boolean).join(", ") || "-"}
                        </TableCell>
                        <TableCell>
                          {customer.squareCustomerId ? (
                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                              Synced
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20">
                              Not Synced
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          {customer.isActive ? (
                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                              Active
                            </Badge>
                          ) : (
                            <Badge variant="outline" className="bg-red-500/10 text-red-400 border-red-500/20">
                              Inactive
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteCustomer(customer.id)}
                            className="text-red-400 hover:text-red-300"
                          >
                            Delete
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </Card>

            {/* Add Customer Sheet */}
            <Sheet open={addCustomerSheetOpen} onOpenChange={setAddCustomerSheetOpen}>
              <SheetContent className="w-full sm:max-w-md overflow-y-auto px-6">
                <SheetHeader>
                  <SheetTitle>Add New Customer</SheetTitle>
                  <SheetDescription>Add a new customer to the bistro</SheetDescription>
                </SheetHeader>
                <form onSubmit={handleAddCustomer} className="space-y-6 mt-6">
                  <div className="space-y-2">
                    <Label htmlFor="customer-first-name">First Name *</Label>
                    <Input
                      id="customer-first-name"
                      placeholder="John"
                      value={newCustomer.firstName}
                      onChange={(e) => setNewCustomer({ ...newCustomer, firstName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-last-name">Last Name *</Label>
                    <Input
                      id="customer-last-name"
                      placeholder="Doe"
                      value={newCustomer.lastName}
                      onChange={(e) => setNewCustomer({ ...newCustomer, lastName: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-email">Email</Label>
                    <Input
                      id="customer-email"
                      type="email"
                      placeholder="john.doe@example.com"
                      value={newCustomer.email}
                      onChange={(e) => setNewCustomer({ ...newCustomer, email: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-phone">Phone</Label>
                    <Input
                      id="customer-phone"
                      type="tel"
                      placeholder="(555) 123-4567"
                      value={newCustomer.phone}
                      onChange={(e) => setNewCustomer({ ...newCustomer, phone: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-address">Address</Label>
                    <Input
                      id="customer-address"
                      placeholder="123 Main St"
                      value={newCustomer.address}
                      onChange={(e) => setNewCustomer({ ...newCustomer, address: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-city">City</Label>
                    <Input
                      id="customer-city"
                      placeholder="New York"
                      value={newCustomer.city}
                      onChange={(e) => setNewCustomer({ ...newCustomer, city: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-state">State</Label>
                    <Input
                      id="customer-state"
                      placeholder="NY"
                      value={newCustomer.state}
                      onChange={(e) => setNewCustomer({ ...newCustomer, state: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-zip">Zip Code</Label>
                    <Input
                      id="customer-zip"
                      placeholder="10001"
                      value={newCustomer.zipCode}
                      onChange={(e) => setNewCustomer({ ...newCustomer, zipCode: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="customer-notes">Notes</Label>
                    <Textarea
                      id="customer-notes"
                      placeholder="Additional notes..."
                      value={newCustomer.notes}
                      onChange={(e) => setNewCustomer({ ...newCustomer, notes: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setAddCustomerSheetOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingCustomer}>
                      {savingCustomer ? "Saving..." : "Add Customer"}
                    </Button>
                  </div>
                </form>
              </SheetContent>
            </Sheet>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}
