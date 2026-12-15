"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Package, Search, X, ExternalLink } from "lucide-react"
import { useRouter } from "next/navigation"

interface Product {
  id: string
  name: string
  sku: string
  size: string | null
  color: string | null
  variant: string | null
  category: string | null
  costPrice: number
  sellingPrice: number | null
  stock: number
  imageUrl: string | null
}

interface Supplier {
  id: string
  name: string
}

interface SupplierProductsDialogProps {
  supplier: Supplier | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

export function SupplierProductsDialog({ supplier, open, onOpenChange }: SupplierProductsDialogProps) {
  const [loading, setLoading] = useState(false)
  const [products, setProducts] = useState<Product[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const router = useRouter()

  useEffect(() => {
    if (open && supplier) {
      fetchProducts()
    }
  }, [open, supplier])

  const fetchProducts = async () => {
    if (!supplier) return

    setLoading(true)
    try {
      const response = await fetch(`/api/suppliers/${supplier.id}/products`)
      const data = await response.json()

      if (response.ok) {
        setProducts(data.products || [])
      } else {
        console.error("API Error:", data)
      }
    } catch (error) {
      console.error("Error fetching supplier products:", error)
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(
    (p) =>
      (p.name?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (p.sku?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
      (p.category?.toLowerCase() || "").includes(searchQuery.toLowerCase())
  )

  const handleProductClick = (productId: string) => {
    router.push(`/dashboard/admin/box-apparel/products?productId=${productId}`)
    onOpenChange(false)
  }

  const currency = (n: number) =>
    `$${(n || 0).toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl max-h-[80vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Package className="h-5 w-5" />
            Products from {supplier?.name}
          </DialogTitle>
          <DialogDescription>
            {loading ? "Loading products..." : `${products.length} product${products.length !== 1 ? 's' : ''} linked to this supplier`}
          </DialogDescription>
        </DialogHeader>

        <div className="flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search products..."
              className="pl-9"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>
          {searchQuery && (
            <Button variant="ghost" size="icon" onClick={() => setSearchQuery("")}>
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        <div className="flex-1 overflow-y-auto -mx-6 px-6">
          {loading ? (
            <div className="flex items-center justify-center py-10 text-muted-foreground">
              Loading products…
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground">
              <Package className="h-12 w-12 mb-3 opacity-50" />
              <p>{searchQuery ? "No products match your search" : "No products linked to this supplier"}</p>
            </div>
          ) : (
            <div className="space-y-2">
              {filteredProducts.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center gap-4 p-3 border rounded-lg hover:bg-muted/50 transition-colors cursor-pointer group"
                  onClick={() => handleProductClick(product.id)}
                >
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-muted flex items-center justify-center">
                    {product.imageUrl ? (
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <Package className="h-6 w-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm truncate">{product.name}</p>
                      {product.category && (
                        <Badge variant="secondary" className="text-xs">
                          {product.category}
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">SKU: {product.sku}</p>
                    {(product.size || product.color || product.variant) && (
                      <p className="text-xs text-muted-foreground truncate">
                        {[product.size, product.color, product.variant].filter(Boolean).join(" • ")}
                      </p>
                    )}
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-sm font-medium">{currency(product.costPrice)}</p>
                    <p className="text-xs text-muted-foreground">Stock: {product.stock}</p>
                  </div>
                  <ExternalLink className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
