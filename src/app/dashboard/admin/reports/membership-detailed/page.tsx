"use client";

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { AppSidebar } from "@/components/app-sidebar"
import { CalendarRange } from "@/components/calendar-range"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar"
import {
  Users,
  DollarSign,
  RefreshCw,
  Download,
  Calendar as CalendarIcon,
  TrendingUp,
  CreditCard,
  AlertCircle
} from "lucide-react"
import { type DateRange } from "react-day-picker"

export default function MembershipDetailedReportsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [dateRange, setDateRange] = useState<DateRange | undefined>()
  const [reports, setReports] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [activeTab, setActiveTab] = useState('currentMembers')

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  // Set default date range to last 30 days
  useEffect(() => {
    const today = new Date()
    today.setHours(23, 59, 59, 999)
    const thirtyDaysAgo = new Date(today)
    thirtyDaysAgo.setDate(today.getDate() - 30)
    thirtyDaysAgo.setHours(0, 0, 0, 0)
    setDateRange({ from: thirtyDaysAgo, to: today })
  }, [])

  // Fetch reports
  useEffect(() => {
    fetchReports()
  }, [dateRange, activeTab])

  const fetchReports = async () => {
    if (!dateRange?.from || !dateRange?.to) return

    setIsLoading(true)
    try {
      const params = new URLSearchParams()
      params.append('type', activeTab)
      params.append('dateFrom', dateRange.from.toISOString().split('T')[0])
      params.append('dateTo', dateRange.to.toISOString().split('T')[0])

      const response = await fetch(`/api/reports/membership-detailed?${params.toString()}`)
      if (!response.ok) throw new Error('Failed to fetch reports')

      const data = await response.json()
      setReports(data)
    } catch (error) {
      console.error('Error fetching reports:', error)
    } finally {
      setIsLoading(false)
    }
  }

  if (status === "loading") {
    return (
      <div className="flex h-screen items-center justify-center bg-white dark:bg-[#090a09]">
        <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
      </div>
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
                  <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/admin/reports">Reports</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Membership Reports</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 px-4 sm:px-6 py-6">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold text-white">Detailed Membership Reports</h1>
              <p className="text-sm text-white/40">
                Comprehensive reports on members, memberships, sales, and payments
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Popover>
                <PopoverTrigger asChild>
                  <Button variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                    <CalendarIcon size={16} className="mr-2" />
                    {dateRange?.from ? (
                      dateRange.to ? (
                        <>
                          {dateRange.from.toLocaleDateString()} - {dateRange.to.toLocaleDateString()}
                        </>
                      ) : (
                        dateRange.from.toLocaleDateString()
                      )
                    ) : (
                      <span>Pick a date range</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 bg-[#0a0a0a] border-white/10" align="end">
                  <CalendarRange
                    dateRange={dateRange}
                    setDateRange={setDateRange}
                  />
                </PopoverContent>
              </Popover>
              <Button onClick={fetchReports} variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                <RefreshCw size={16} className="mr-2" />
                Refresh
              </Button>
              <Button variant="outline" className="bg-white/5 border-white/10 text-white hover:bg-white/10">
                <Download size={16} className="mr-2" />
                Export
              </Button>
            </div>
          </div>

          {/* Reports Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="bg-white/5 border-white/10">
              <TabsTrigger value="currentMembers" className="data-[state=active]:bg-lime-600">
                <Users size={16} className="mr-2" />
                Current Members
              </TabsTrigger>
              <TabsTrigger value="currentMemberships" className="data-[state=active]:bg-lime-600">
                <Users size={16} className="mr-2" />
                Memberships
              </TabsTrigger>
              <TabsTrigger value="expiringMemberships" className="data-[state=active]:bg-lime-600">
                <AlertCircle size={16} className="mr-2" />
                Expiring
              </TabsTrigger>
              <TabsTrigger value="newMembers" className="data-[state=active]:bg-lime-600">
                <TrendingUp size={16} className="mr-2" />
                New Members
              </TabsTrigger>
              <TabsTrigger value="cancelledMemberships" className="data-[state=active]:bg-lime-600">
                <Users size={16} className="mr-2" />
                Cancelled
              </TabsTrigger>
              <TabsTrigger value="sales" className="data-[state=active]:bg-lime-600">
                <DollarSign size={16} className="mr-2" />
                Sales
              </TabsTrigger>
              <TabsTrigger value="payments" className="data-[state=active]:bg-lime-600">
                <CreditCard size={16} className="mr-2" />
                Payments
              </TabsTrigger>
            </TabsList>

            {/* Current Members Tab */}
            <TabsContent value="currentMembers">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">Current Active Members</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.currentMembers?.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10">
                          <TableHead className="text-white/60">Name</TableHead>
                          <TableHead className="text-white/60">Email</TableHead>
                          <TableHead className="text-white/60">Membership Type</TableHead>
                          <TableHead className="text-white/60">Start Date</TableHead>
                          <TableHead className="text-white/60">End Date</TableHead>
                          <TableHead className="text-white/60">Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reports.currentMembers.map((member: any) => (
                          <TableRow key={member.id} className="border-white/10">
                            <TableCell className="text-white">
                              {member.firstName} {member.lastName}
                            </TableCell>
                            <TableCell className="text-white/60">{member.email}</TableCell>
                            <TableCell className="text-white/60">
                              {member.membership.membershipType.replace('_', ' ')}
                            </TableCell>
                            <TableCell className="text-white/60">
                              {new Date(member.startDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell className="text-white/60">
                              {new Date(member.endDate).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              <Badge className="bg-green-500/10 text-green-400 border-green-500/20">
                                Active
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-white/60">No current members found</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Current Memberships Tab */}
            <TabsContent value="currentMemberships">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">Membership Types</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.currentMemberships?.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10">
                          <TableHead className="text-white/60">Type</TableHead>
                          <TableHead className="text-white/60">Subtype</TableHead>
                          <TableHead className="text-white/60">Price</TableHead>
                          <TableHead className="text-white/60">Duration</TableHead>
                          <TableHead className="text-white/60">Active Members</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reports.currentMemberships.map((membership: any) => (
                          <TableRow key={membership.id} className="border-white/10">
                            <TableCell className="text-white">
                              {membership.membershipType.replace('_', ' ')}
                            </TableCell>
                            <TableCell className="text-white/60">
                              {membership.membershipSubtype.replace('_', ' ')}
                            </TableCell>
                            <TableCell className="text-white/60">
                              ${membership.finalPrice}
                            </TableCell>
                            <TableCell className="text-white/60">
                              {membership.durationDays} days
                            </TableCell>
                            <TableCell className="text-white">
                              {membership.members?.length || 0}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-white/60">No memberships found</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Expiring Memberships Tab */}
            <TabsContent value="expiringMemberships">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">Expiring Memberships (Next 30 Days)</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.expiringMemberships?.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10">
                          <TableHead className="text-white/60">Name</TableHead>
                          <TableHead className="text-white/60">Email</TableHead>
                          <TableHead className="text-white/60">Membership Type</TableHead>
                          <TableHead className="text-white/60">Expiry Date</TableHead>
                          <TableHead className="text-white/60">Days Left</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reports.expiringMemberships.map((member: any) => {
                          const daysLeft = Math.ceil((new Date(member.endDate).getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24))
                          return (
                            <TableRow key={member.id} className="border-white/10">
                              <TableCell className="text-white">
                                {member.firstName} {member.lastName}
                              </TableCell>
                              <TableCell className="text-white/60">{member.email}</TableCell>
                              <TableCell className="text-white/60">
                                {member.membership.membershipType.replace('_', ' ')}
                              </TableCell>
                              <TableCell className="text-white/60">
                                {new Date(member.endDate).toLocaleDateString()}
                              </TableCell>
                              <TableCell>
                                <Badge className={daysLeft <= 7 ? "bg-red-500/10 text-red-400 border-red-500/20" : "bg-yellow-500/10 text-yellow-400 border-yellow-500/20"}>
                                  {daysLeft} days
                                </Badge>
                              </TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-white/60">No expiring memberships found</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* New Members Tab */}
            <TabsContent value="newMembers">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">New Members (Selected Period)</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.newMembers?.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10">
                          <TableHead className="text-white/60">Name</TableHead>
                          <TableHead className="text-white/60">Email</TableHead>
                          <TableHead className="text-white/60">Membership Type</TableHead>
                          <TableHead className="text-white/60">Joined Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reports.newMembers.map((member: any) => (
                          <TableRow key={member.id} className="border-white/10">
                            <TableCell className="text-white">
                              {member.firstName} {member.lastName}
                            </TableCell>
                            <TableCell className="text-white/60">{member.email}</TableCell>
                            <TableCell className="text-white/60">
                              {member.membership.membershipType.replace('_', ' ')}
                            </TableCell>
                            <TableCell className="text-white/60">
                              {new Date(member.createdAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-white/60">No new members found in this period</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Cancelled Memberships Tab */}
            <TabsContent value="cancelledMemberships">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">Cancelled Memberships (Selected Period)</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.cancelledMemberships?.length > 0 ? (
                    <Table>
                      <TableHeader>
                        <TableRow className="border-white/10">
                          <TableHead className="text-white/60">Name</TableHead>
                          <TableHead className="text-white/60">Email</TableHead>
                          <TableHead className="text-white/60">Membership Type</TableHead>
                          <TableHead className="text-white/60">Cancelled Date</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {reports.cancelledMemberships.map((member: any) => (
                          <TableRow key={member.id} className="border-white/10">
                            <TableCell className="text-white">
                              {member.firstName} {member.lastName}
                            </TableCell>
                            <TableCell className="text-white/60">{member.email}</TableCell>
                            <TableCell className="text-white/60">
                              {member.membership.membershipType.replace('_', ' ')}
                            </TableCell>
                            <TableCell className="text-white/60">
                              {new Date(member.updatedAt).toLocaleDateString()}
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <div className="text-center py-12 text-white/60">No cancelled memberships found in this period</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Sales Tab */}
            <TabsContent value="sales">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">Sales Report</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.sales ? (
                    <>
                      <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="bg-white/5 rounded-lg p-4">
                          <div className="text-sm text-white/60">Total Sales</div>
                          <div className="text-2xl font-bold text-white">
                            ${reports.sales.totalSales.toLocaleString()}
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-4">
                          <div className="text-sm text-white/60">Total Revenue</div>
                          <div className="text-2xl font-bold text-white">
                            ${reports.sales.totalRevenue.toLocaleString()}
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-4">
                          <div className="text-sm text-white/60">Total Orders</div>
                          <div className="text-2xl font-bold text-white">
                            {reports.sales.totalOrders}
                          </div>
                        </div>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow className="border-white/10">
                            <TableHead className="text-white/60">Date</TableHead>
                            <TableHead className="text-white/60">Product</TableHead>
                            <TableHead className="text-white/60">Quantity</TableHead>
                            <TableHead className="text-white/60">Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {reports.sales.sales.slice(0, 50).map((sale: any) => (
                            <TableRow key={sale.id} className="border-white/10">
                              <TableCell className="text-white/60">
                                {new Date(sale.saleDate).toLocaleDateString()}
                              </TableCell>
                              <TableCell className="text-white">
                                {sale.product?.name || 'N/A'}
                              </TableCell>
                              <TableCell className="text-white/60">{sale.quantity}</TableCell>
                              <TableCell className="text-white">
                                ${(sale.totalAmount || 0).toLocaleString()}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </>
                  ) : (
                    <div className="text-center py-12 text-white/60">No sales data found</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>

            {/* Payments Tab */}
            <TabsContent value="payments">
              <Card className="bg-[#0a0a0a] border-white/6">
                <CardHeader>
                  <CardTitle className="text-white">Payments Report</CardTitle>
                </CardHeader>
                <CardContent>
                  {isLoading ? (
                    <div className="flex items-center justify-center py-12">
                      <RefreshCw className="h-8 w-8 animate-spin text-lime-600" />
                    </div>
                  ) : reports?.payments ? (
                    <>
                      <div className="grid grid-cols-3 gap-4 mb-6">
                        <div className="bg-white/5 rounded-lg p-4">
                          <div className="text-sm text-white/60">Total Received</div>
                          <div className="text-2xl font-bold text-white">
                            ${reports.payments.totalReceived.toLocaleString()}
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-4">
                          <div className="text-sm text-white/60">Cash Payments</div>
                          <div className="text-2xl font-bold text-white">
                            ${reports.payments.cashPayments.toLocaleString()}
                          </div>
                        </div>
                        <div className="bg-white/5 rounded-lg p-4">
                          <div className="text-sm text-white/60">Card Payments</div>
                          <div className="text-2xl font-bold text-white">
                            ${reports.payments.cardPayments.toLocaleString()}
                          </div>
                        </div>
                      </div>
                      <Table>
                        <TableHeader>
                          <TableRow className="border-white/10">
                            <TableHead className="text-white/60">Payment Method</TableHead>
                            <TableHead className="text-white/60">Count</TableHead>
                            <TableHead className="text-white/60">Total Amount</TableHead>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {reports.payments.paymentMethods.map((pm: any) => (
                            <TableRow key={pm.name} className="border-white/10">
                              <TableCell className="text-white">{pm.name}</TableCell>
                              <TableCell className="text-white/60">{pm.count}</TableCell>
                              <TableCell className="text-white">
                                ${pm.total.toLocaleString()}
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </>
                  ) : (
                    <div className="text-center py-12 text-white/60">No payment data found</div>
                  )}
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
