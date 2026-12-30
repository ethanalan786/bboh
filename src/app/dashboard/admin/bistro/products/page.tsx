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
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Pagination } from "@/components/ui/pagination"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  AlertTriangle,
  MoreHorizontal,
  Package,
  Pencil,
  Search,
  Wallet,
  Wallet2,
  TrendingUp,
  Filter,
  ArrowUpDown,
  X,
  Plus,
  Settings,
  Copy,
  Trash2,
  Download,
} from "lucide-react"

import { useEffect, useState } from "react"
import { format } from "date-fns"
import { toast, Toaster } from "@/components/ui/toast"
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'

type Status = "In Stock" | "Low Stock" | "Out of Stock"

interface Product {
  id: string
  name: string
  sku: string
  category: string
  description: string | null
  costPrice: number
  sellingPrice: number
  stock: number
  minStockLevel: number
  squareItemId: string | null
  squareVariationId: string | null
  isActive: boolean
  createdAt: Date
  updatedAt: Date
}

interface Stats {
  totalProducts: number
  totalStockValue: number
  totalCostValue: number
  totalProfitValue: number
  lowStockItems: number
  totalSales: number
}

const currency = (n: number) =>
  `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

function StatusBadge({ status }: { status: Status }) {
  const styles: Record<Status, string> = {
    "In Stock": "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
    "Low Stock": "bg-amber-500/10 text-amber-400 border-amber-500/20",
    "Out of Stock": "bg-red-500/10 text-red-400 border-red-500/20",
  }
  return (
    <Badge variant="outline" className={`font-normal ${styles[status]}`}>
      {status}
    </Badge>
  )
}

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

export default function BistroProductsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role");
    }
  }, [status, session, router]);

  const [currentPage, setCurrentPage] = useState(1)
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [stats, setStats] = useState<Stats>({
    totalProducts: 0,
    totalStockValue: 0,
    totalCostValue: 0,
    totalProfitValue: 0,
    lowStockItems: 0,
    totalSales: 0,
  })
  const [loading, setLoading] = useState(true)
  const [totalPages, setTotalPages] = useState(1)
  const [selectedProducts, setSelectedProducts] = useState<Set<string>>(new Set())
  const [addProductSheetOpen, setAddProductSheetOpen] = useState(false)
  const [editProductSheetOpen, setEditProductSheetOpen] = useState(false)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)
  const [newProduct, setNewProduct] = useState({
    name: "",
    sku: "",
    category: "",
    description: "",
    costPrice: "",
    sellingPrice: "",
    stock: "",
    minStockLevel: "",
  })
  const [savingProduct, setSavingProduct] = useState(false)
  const [categories, setCategories] = useState<string[]>([])

  // Filter states
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [sortBy, setSortBy] = useState("name")
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc")
  const [showFilters, setShowFilters] = useState(false)

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/bistro/products`)
      const data = await response.json()

      if (response.ok) {
        setProducts(data.products || [])
        setFilteredProducts(data.products || [])
        setStats({
          totalProducts: data.stats?.totalProducts || 0,
          totalStockValue: data.stats?.totalStockValue || 0,
          totalCostValue: data.stats?.totalCostValue || 0,
          totalProfitValue: data.stats?.totalProfitValue || 0,
          lowStockItems: data.stats?.lowStockItems || 0,
          totalSales: data.stats?.totalSales || 0,
        })
        setTotalPages(Math.ceil((data.products?.length || 0) / 10))
      } else {
        console.error("API Error:", data)
      }
    } catch (error) {
      console.error("Error fetching products:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchProducts()
  }, [])

  // Fetch unique categories from database
  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('/api/bistro/products')
        const data = await response.json()
        if (response.ok && data.products) {
          const uniqueCategories = Array.from(new Set(data.products.map((p: Product) => p.category)))
          setCategories(uniqueCategories.sort())
        }
      } catch (error) {
        console.error('Error fetching categories:', error)
      }
    }
    fetchCategories()
  }, [])

  // Apply filters
  useEffect(() => {
    let filtered = [...products]

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(
        (p) =>
          (p.name?.toLowerCase() || "").includes(query) ||
          (p.sku?.toLowerCase() || "").includes(query) ||
          (p.category?.toLowerCase() || "").includes(query)
      )
    }

    // Category filter
    if (categoryFilter !== "all") {
      filtered = filtered.filter((p) => p.category === categoryFilter)
    }

    // Status filter
    if (statusFilter !== "all") {
      filtered = filtered.filter((p) => {
        if (p.stock <= 0) return statusFilter === "Out of Stock"
        if (p.stock <= p.minStockLevel) return statusFilter === "Low Stock"
        return statusFilter === "In Stock"
      })
    }

    // Sorting
    filtered.sort((a, b) => {
      let comparison = 0
      switch (sortBy) {
        case "name":
          comparison = a.name.localeCompare(b.name)
          break
        case "sku":
          comparison = a.sku.localeCompare(b.sku)
          break
        case "stock":
          comparison = a.stock - b.stock
          break
        case "price":
          comparison = a.sellingPrice - b.sellingPrice
          break
        case "profit":
          comparison = (a.sellingPrice - a.costPrice) - (b.sellingPrice - b.costPrice)
          break
        default:
          comparison = 0
      }
      return sortOrder === "asc" ? comparison : -comparison
    })

    setFilteredProducts(filtered)
    setTotalPages(Math.ceil(filtered.length / 10))
    setCurrentPage(1)
  }, [searchQuery, categoryFilter, statusFilter, sortBy, sortOrder, products])

  const handlePageChange = (page: number) => setCurrentPage(page)
  const clearFilters = () => {
    setSearchQuery("")
    setCategoryFilter("all")
    setStatusFilter("all")
    setSortBy("name")
    setSortOrder("asc")
  }

  const handleSelectProduct = (productId: string) => {
    setSelectedProducts(prev => {
      const newSet = new Set(prev)
      if (newSet.has(productId)) {
        newSet.delete(productId)
      } else {
        newSet.add(productId)
      }
      return newSet
    })
  }

  const handleSelectAll = (checked: boolean) => {
    if (checked) {
      setSelectedProducts(new Set(currentProducts.map(p => p.id)))
    } else {
      setSelectedProducts(new Set())
    }
  }

  const exportToCSV = () => {
    if (filteredProducts.length === 0) {
      return
    }

    // CSV headers
    const headers = [
      "Name",
      "SKU",
      "Category",
      "Description",
      "Stock",
      "Min Stock Level",
      "Cost Price",
      "Selling Price",
      "Profit Per Unit",
      "Square Synced",
      "Status",
      "Created At"
    ]

    // CSV rows
    const rows = filteredProducts.map(product => {
      const profit = product.sellingPrice - product.costPrice
      const status = product.stock <= 0 ? "Out of Stock" : product.stock <= product.minStockLevel ? "Low Stock" : "In Stock"
      const dateObj = product.createdAt instanceof Date ? product.createdAt : new Date(product.createdAt)

      return [
        `"${product.name.replace(/"/g, '""')}"`,
        product.sku,
        product.category,
        `"${(product.description || "").replace(/"/g, '""')}"`,
        product.stock.toString(),
        product.minStockLevel.toString(),
        product.costPrice.toFixed(2),
        product.sellingPrice.toFixed(2),
        profit.toFixed(2),
        product.squareItemId ? "Yes" : "No",
        status,
        format(dateObj, "MMM d, yyyy HH:mm")
      ]
    })

    // Combine headers and rows
    const csvContent = [
      headers.join(","),
      ...rows.map(row => row.join(","))
    ].join("\n")

    // Create blob and download
    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" })
    const link = document.createElement("a")
    const url = URL.createObjectURL(blob)

    link.setAttribute("href", url)
    link.setAttribute("download", `bistro-products-${format(new Date(), "yyyy-MM-dd-HHmm")}.csv`)
    link.style.visibility = "hidden"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  const handleDeleteProduct = async (productId: string) => {
    if (!confirm("Are you sure you want to delete this product?")) {
      return
    }

    try {
      const response = await fetch(`/api/bistro/products/${productId}`, {
        method: "DELETE",
      })

      if (!response.ok) {
        throw new Error("Failed to delete product")
      }

      toast.add({ title: "Product deleted successfully", type: "success" })
      fetchProducts()
    } catch (error) {
      console.error("Error deleting product:", error)
      toast.add({ title: "Failed to delete product", type: "error" })
    }
  }

  const handleAddProduct = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!newProduct.name || !newProduct.sku || !newProduct.category || !newProduct.sellingPrice) {
      toast.add({ title: "Please fill in all required fields", type: "error" })
      return
    }

    setSavingProduct(true)
    try {
      const response = await fetch('/api/bistro/products', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newProduct.name,
          sku: newProduct.sku,
          category: newProduct.category,
          description: newProduct.description || null,
          costPrice: parseFloat(newProduct.costPrice) || 0,
          sellingPrice: parseFloat(newProduct.sellingPrice),
          stock: parseInt(newProduct.stock) || 0,
          minStockLevel: parseInt(newProduct.minStockLevel) || 10,
          isActive: true,
          userId: session?.user?.id,
          userName: session?.user?.name || session?.user?.email,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to create product")
      }

      toast.add({ title: "Product created successfully", type: "success" })
      setAddProductSheetOpen(false)
      setNewProduct({
        name: "",
        sku: "",
        category: "",
        description: "",
        costPrice: "",
        sellingPrice: "",
        stock: "",
        minStockLevel: "",
      })
      fetchProducts()
    } catch (error) {
      console.error("Error creating product:", error)
      toast.add({ title: "Failed to create product", type: "error" })
    } finally {
      setSavingProduct(false)
    }
  }

  const handleEditProduct = (productId: string) => {
    const product = products.find(p => p.id === productId)
    if (!product) return

    setEditingProduct(product)
    setEditProductSheetOpen(true)
  }

  const handleUpdateProduct = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!editingProduct) return

    setSavingProduct(true)
    try {
      const response = await fetch(`/api/bistro/products/${editingProduct.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: editingProduct.name,
          sku: editingProduct.sku,
          category: editingProduct.category,
          description: editingProduct.description,
          costPrice: editingProduct.costPrice,
          sellingPrice: editingProduct.sellingPrice,
          stock: editingProduct.stock,
          minStockLevel: editingProduct.minStockLevel,
          isActive: editingProduct.isActive,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to update product")
      }

      toast.add({ title: "Product updated successfully", type: "success" })
      setEditProductSheetOpen(false)
      setEditingProduct(null)
      fetchProducts()
    } catch (error) {
      console.error("Error updating product:", error)
      toast.add({ title: "Failed to update product", type: "error" })
    } finally {
      setSavingProduct(false)
    }
  }

  const handleDuplicateProduct = async (productId: string) => {
    try {
      const response = await fetch("/api/bistro/products/bulk", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "duplicate",
          productIds: [productId],
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to duplicate product")
      }

      toast.add({ title: "Product duplicated successfully", type: "success" })
      fetchProducts()
    } catch (error) {
      console.error("Error duplicating product:", error)
      toast.add({ title: "Failed to duplicate product", type: "error" })
    }
  }

  const getStatus = (product: Product): Status => {
    if (product.stock <= 0) return "Out of Stock"
    if (product.stock <= product.minStockLevel) return "Low Stock"
    return "In Stock"
  }

  const rangeStart = filteredProducts.length > 0 ? (currentPage - 1) * 10 + 1 : 0
  const rangeEnd = Math.min(currentPage * 10, filteredProducts.length)
  const currentProducts = filteredProducts.slice((currentPage - 1) * 10, currentPage * 10)
  const hasActiveFilters = searchQuery || categoryFilter !== "all" || statusFilter !== "all"

  // Get unique categories (already fetched in categories state)

  return (
    <div className="font-archivo">
      <Toaster />
      <SidebarProvider>
        <AppSidebar />
        <SidebarInset>
          <header className="flex h-14 shrink-0 items-center gap-2 border-b">
            <div className="flex items-center gap-2 px-4">
              <SidebarTrigger className="-ml-1" />
              <Separator orientation="vertical" className="mr-2 h-4" />
              <Breadcrumb>
                <BreadcrumbList>
                  <BreadcrumbItem className="hidden md:block">
                    <BreadcrumbLink href="/dashboard/admin">Burn Box Bistro</BreadcrumbLink>
                  </BreadcrumbItem>
                  <BreadcrumbSeparator className="hidden md:block" />
                  <BreadcrumbItem>
                    <BreadcrumbPage>Products</BreadcrumbPage>
                  </BreadcrumbItem>
                </BreadcrumbList>
              </Breadcrumb>
            </div>
          </header>

          <div className="flex flex-1 flex-col gap-5 p-4 sm:gap-6 sm:p-6">
            {/* Page header */}
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h1 className="text-xl font-semibold tracking-tight">Products</h1>
                <p className="text-sm text-muted-foreground mt-0.5">
                  Manage your bistro menu items, stock levels and pricing.
                </p>
              </div>

              <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center">
                <div className="relative w-full sm:w-64">
                  <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input
                    placeholder="Search products..."
                    className="pl-9"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                  />
                </div>
                <div className="flex items-center gap-2">
                  <Button onClick={() => setAddProductSheetOpen(true)}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add Product
                  </Button>
                  <Popover open={showFilters} onOpenChange={setShowFilters}>
                    <PopoverTrigger>
                      <Button variant="outline" size="icon" className={hasActiveFilters ? "bg-accent" : ""}>
                        <Filter className="h-4 w-4" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-72 p-4" align="end">
                      <div className="space-y-4">
                        <div className="flex items-center justify-between">
                          <h3 className="font-semibold text-sm">Filters</h3>
                          {hasActiveFilters && (
                            <Button variant="ghost" size="sm" onClick={clearFilters}>
                              <X className="h-3 w-3 mr-1" />
                              Clear
                            </Button>
                          )}
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium">Category</label>
                          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All categories</SelectItem>
                              {categories.map((category) => (
                                <SelectItem key={category} value={category}>
                                  {category}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium">Stock Status</label>
                          <Select value={statusFilter} onValueChange={setStatusFilter}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="all">All statuses</SelectItem>
                              <SelectItem value="In Stock">In Stock</SelectItem>
                              <SelectItem value="Low Stock">Low Stock</SelectItem>
                              <SelectItem value="Out of Stock">Out of Stock</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium">Sort By</label>
                          <Select value={sortBy} onValueChange={setSortBy}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="name">Name</SelectItem>
                              <SelectItem value="sku">SKU</SelectItem>
                              <SelectItem value="stock">Stock</SelectItem>
                              <SelectItem value="price">Price</SelectItem>
                              <SelectItem value="profit">Profit</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-2">
                          <label className="text-xs font-medium">Sort Order</label>
                          <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as "asc" | "desc")}>
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="asc">Ascending</SelectItem>
                              <SelectItem value="desc">Descending</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                  <Button variant="outline" size="icon" onClick={exportToCSV} disabled={loading || filteredProducts.length === 0}>
                    <Download className="h-4 w-4" />
                  </Button>
                  <Button variant="outline" size="icon" onClick={fetchProducts} disabled={loading}>
                    <AlertTriangle className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
                  </Button>
                </div>
              </div>
            </div>

            {/* Stats strip */}
            <Card className="grid grid-cols-2 divide-x divide-y divide-border p-0 sm:grid-cols-3 lg:grid-cols-6 lg:divide-y-0">
              <StatCell icon={Package} label="Total Products" value={loading ? "—" : String(stats.totalProducts)} />
              <StatCell icon={Wallet} label="Stock Value" value={loading ? "—" : currency(stats.totalStockValue)} tone="positive" />
              <StatCell icon={Wallet2} label="Cost Value" value={loading ? "—" : currency(stats.totalCostValue)} />
              <StatCell icon={TrendingUp} label="Profit Value" value={loading ? "—" : currency(stats.totalProfitValue)} tone="positive" />
              <StatCell icon={AlertTriangle} label="Low Stock" value={loading ? "—" : String(stats.lowStockItems)} tone="warning" />
              <StatCell icon={Package} label="Total Sales" value={loading ? "—" : String(stats.totalSales)} />
            </Card>

            {/* Products table */}
            <Card className="overflow-hidden p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-12">
                      <Checkbox
                        checked={selectedProducts.size === currentProducts.length && currentProducts.length > 0}
                        onCheckedChange={handleSelectAll}
                      />
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" className="h-auto p-0 font-medium" onClick={() => { setSortBy("name"); setSortOrder(sortBy === "name" && sortOrder === "asc" ? "desc" : "asc") }}>
                        Product <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" className="h-auto p-0 font-medium" onClick={() => { setSortBy("sku"); setSortOrder(sortBy === "sku" && sortOrder === "asc" ? "desc" : "asc") }}>
                        SKU <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" className="h-auto p-0 font-medium" onClick={() => { setSortBy("stock"); setSortOrder(sortBy === "stock" && sortOrder === "asc" ? "desc" : "asc") }}>
                        Stock <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>
                      <Button variant="ghost" size="sm" className="h-auto p-0 font-medium" onClick={() => { setSortBy("price"); setSortOrder(sortBy === "price" && sortOrder === "asc" ? "desc" : "asc") }}>
                        Price <ArrowUpDown className="ml-2 h-3 w-3" />
                      </Button>
                    </TableHead>
                    <TableHead>Cost</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Square</TableHead>
                    <TableHead className="w-12"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {loading ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        Loading products...
                      </TableCell>
                    </TableRow>
                  ) : currentProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={10} className="text-center py-8">
                        No products found
                      </TableCell>
                    </TableRow>
                  ) : (
                    currentProducts.map((product) => (
                      <TableRow key={product.id}>
                        <TableCell>
                          <Checkbox
                            checked={selectedProducts.has(product.id)}
                            onCheckedChange={() => handleSelectProduct(product.id)}
                          />
                        </TableCell>
                        <TableCell className="font-medium">{product.name}</TableCell>
                        <TableCell className="text-muted-foreground">{product.sku}</TableCell>
                        <TableCell>{product.category}</TableCell>
                        <TableCell className="font-medium">{product.stock}</TableCell>
                        <TableCell className="font-medium">{currency(product.sellingPrice)}</TableCell>
                        <TableCell className="text-muted-foreground">{currency(product.costPrice)}</TableCell>
                        <TableCell>
                          <StatusBadge status={getStatus(product)} />
                        </TableCell>
                        <TableCell>
                          {product.squareItemId ? (
                            <Badge variant="outline" className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20">Synced</Badge>
                          ) : (
                            <Badge variant="outline" className="bg-amber-500/10 text-amber-400 border-amber-500/20">Not Synced</Badge>
                          )}
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleEditProduct(product.id)}>
                                <Pencil className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleDuplicateProduct(product.id)}>
                                <Copy className="h-4 w-4 mr-2" />
                                Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuItem
                                onClick={() => handleDeleteProduct(product.id)}
                                className="text-red-600"
                              >
                                <Trash2 className="h-4 w-4 mr-2" />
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

              {/* Pagination */}
              <div className="flex flex-col gap-3 border-t p-4 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs text-muted-foreground">
                  {loading ? "Loading…" : `Showing ${rangeStart}–${rangeEnd} of ${filteredProducts.length}`}
                </p>
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={handlePageChange}
                  className="w-full sm:w-auto justify-start sm:justify-end"
                />
              </div>
            </Card>

            {/* Add Product Sheet */}
            <Sheet open={addProductSheetOpen} onOpenChange={setAddProductSheetOpen}>
              <SheetContent className="w-full sm:max-w-md overflow-y-auto px-6">
                <SheetHeader>
                  <SheetTitle>Add New Product</SheetTitle>
                  <SheetDescription>Create a new bistro menu item</SheetDescription>
                </SheetHeader>
                <form onSubmit={handleAddProduct} className="space-y-6 mt-6">
                  <div className="space-y-2">
                    <Label htmlFor="product-name">Product Name *</Label>
                    <Input
                      id="product-name"
                      placeholder="e.g., Classic Burger"
                      value={newProduct.name}
                      onChange={(e) => setNewProduct({ ...newProduct, name: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-sku">SKU *</Label>
                    <Input
                      id="product-sku"
                      placeholder="e.g., BIS-BUR-001"
                      value={newProduct.sku}
                      onChange={(e) => setNewProduct({ ...newProduct, sku: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-category">Category *</Label>
                    <Select
                      value={newProduct.category}
                      onValueChange={(value) => setNewProduct({ ...newProduct, category: value })}
                      required
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Select category" />
                      </SelectTrigger>
                      <SelectContent>
                        {categories.length > 0 ? (
                          categories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))
                        ) : (
                          <SelectItem value="custom" disabled>
                            No categories found
                          </SelectItem>
                        )}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-selling-price">Selling Price ($) *</Label>
                    <Input
                      id="product-selling-price"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 12.00"
                      value={newProduct.sellingPrice}
                      onChange={(e) => setNewProduct({ ...newProduct, sellingPrice: e.target.value })}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-cost-price">Cost Price ($)</Label>
                    <Input
                      id="product-cost-price"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 4.50"
                      value={newProduct.costPrice}
                      onChange={(e) => setNewProduct({ ...newProduct, costPrice: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-stock">Initial Stock</Label>
                    <Input
                      id="product-stock"
                      type="number"
                      placeholder="e.g., 50"
                      value={newProduct.stock}
                      onChange={(e) => setNewProduct({ ...newProduct, stock: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-min-stock">Minimum Stock Level</Label>
                    <Input
                      id="product-min-stock"
                      type="number"
                      placeholder="e.g., 10"
                      value={newProduct.minStockLevel}
                      onChange={(e) => setNewProduct({ ...newProduct, minStockLevel: e.target.value })}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="product-description">Description</Label>
                    <Textarea
                      id="product-description"
                      placeholder="Product description..."
                      value={newProduct.description}
                      onChange={(e) => setNewProduct({ ...newProduct, description: e.target.value })}
                      rows={3}
                    />
                  </div>

                  <div className="flex justify-end gap-3 pt-4">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => setAddProductSheetOpen(false)}
                    >
                      Cancel
                    </Button>
                    <Button type="submit" disabled={savingProduct}>
                      {savingProduct ? "Saving..." : "Save Product"}
                    </Button>
                  </div>
                </form>
              </SheetContent>
            </Sheet>

            {/* Edit Product Sheet */}
            <Sheet open={editProductSheetOpen} onOpenChange={setEditProductSheetOpen}>
              <SheetContent className="w-full sm:max-w-md overflow-y-auto px-6">
                <SheetHeader>
                  <SheetTitle>Edit Product</SheetTitle>
                  <SheetDescription>Update product details</SheetDescription>
                </SheetHeader>
                {editingProduct && (
                  <form onSubmit={handleUpdateProduct} className="space-y-6 mt-6">
                    <div className="space-y-2">
                      <Label htmlFor="edit-product-name">Product Name *</Label>
                      <Input
                        id="edit-product-name"
                        value={editingProduct.name}
                        onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-sku">SKU *</Label>
                      <Input
                        id="edit-product-sku"
                        value={editingProduct.sku}
                        onChange={(e) => setEditingProduct({ ...editingProduct, sku: e.target.value })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-category">Category *</Label>
                      <Select
                        value={editingProduct.category}
                        onValueChange={(value) => setEditingProduct({ ...editingProduct, category: value })}
                        required
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((cat) => (
                            <SelectItem key={cat} value={cat}>
                              {cat}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-selling-price">Selling Price ($) *</Label>
                      <Input
                        id="edit-product-selling-price"
                        type="number"
                        step="0.01"
                        value={editingProduct.sellingPrice}
                        onChange={(e) => setEditingProduct({ ...editingProduct, sellingPrice: parseFloat(e.target.value) || 0 })}
                        required
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-cost-price">Cost Price ($)</Label>
                      <Input
                        id="edit-product-cost-price"
                        type="number"
                        step="0.01"
                        value={editingProduct.costPrice}
                        onChange={(e) => setEditingProduct({ ...editingProduct, costPrice: parseFloat(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-stock">Stock</Label>
                      <Input
                        id="edit-product-stock"
                        type="number"
                        value={editingProduct.stock}
                        onChange={(e) => setEditingProduct({ ...editingProduct, stock: parseInt(e.target.value) || 0 })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-min-stock">Minimum Stock Level</Label>
                      <Input
                        id="edit-product-min-stock"
                        type="number"
                        value={editingProduct.minStockLevel}
                        onChange={(e) => setEditingProduct({ ...editingProduct, minStockLevel: parseInt(e.target.value) || 10 })}
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="edit-product-description">Description</Label>
                      <Textarea
                        id="edit-product-description"
                        value={editingProduct.description || ""}
                        onChange={(e) => setEditingProduct({ ...editingProduct, description: e.target.value })}
                        rows={3}
                      />
                    </div>

                    <div className="flex justify-end gap-3 pt-4">
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => setEditProductSheetOpen(false)}
                      >
                        Cancel
                      </Button>
                      <Button type="submit" disabled={savingProduct}>
                        {savingProduct ? "Saving..." : "Update Product"}
                      </Button>
                    </div>
                  </form>
                )}
              </SheetContent>
            </Sheet>
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  )
}
