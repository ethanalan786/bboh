"use client"

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { 
  Clock, 
  Calendar, 
  MapPin, 
  CheckCircle2, 
  XCircle, 
  LogOut, 
  Coffee,
  History,
  Plus,
  Loader2
} from 'lucide-react'

interface CheckIn {
  id: string
  checkInTime: string
  checkOutTime: string | null
  location: string
  notes: string | null
}

interface SmoothieOrder {
  id: string
  recipeName: string
  quantity: number
  price: number
  orderDate: string
  status: string
  notes: string | null
}

interface Recipe {
  id: string
  name: string
  sellingPrice: number
  description: string | null
}

export default function MemberPortalPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  
  const [memberInfo, setMemberInfo] = useState<any>(null)
  const [checkIns, setCheckIns] = useState<CheckIn[]>([])
  const [smoothieOrders, setSmoothieOrders] = useState<SmoothieOrder[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  // Check-in state
  const [isCheckedIn, setIsCheckedIn] = useState(false)
  const [currentCheckIn, setCurrentCheckIn] = useState<CheckIn | null>(null)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  
  // Smoothie order state
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false)
  const [selectedRecipe, setSelectedRecipe] = useState('')
  const [orderQuantity, setOrderQuantity] = useState(1)
  const [orderNotes, setOrderNotes] = useState('')
  const [isOrdering, setIsOrdering] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== 'CUSTOMER') {
      router.push("/dashboard")
    }
  }, [status, session, router])

  useEffect(() => {
    if (status === "authenticated") {
      fetchData()
    }
  }, [status])

  const fetchData = async () => {
    try {
      const [checkInRes, historyRes, ordersRes, recipesRes] = await Promise.all([
        fetch('/api/members/check-in'),
        fetch('/api/members/check-in/history'),
        fetch('/api/members/smoothie-orders'),
        fetch('/api/recipes/public')
      ])

      if (checkInRes.ok) {
        const data = await checkInRes.json()
        setIsCheckedIn(data.checkedIn)
        setCurrentCheckIn(data.checkIn)
      }

      if (historyRes.ok) {
        setCheckIns(await historyRes.json())
      }

      if (ordersRes.ok) {
        setSmoothieOrders(await ordersRes.json())
      }

      if (recipesRes.ok) {
        setRecipes(await recipesRes.json())
      }
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckIn = async () => {
    setIsCheckingIn(true)
    try {
      const response = await fetch('/api/members/check-in', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ location: 'main' })
      })

      if (response.ok) {
        fetchData()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to check in')
      }
    } catch (error) {
      console.error('Error checking in:', error)
      alert('Failed to check in')
    } finally {
      setIsCheckingIn(false)
    }
  }

  const handleCheckOut = async () => {
    setIsCheckingIn(true)
    try {
      const response = await fetch('/api/members/check-in', {
        method: 'PUT'
      })

      if (response.ok) {
        fetchData()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to check out')
      }
    } catch (error) {
      console.error('Error checking out:', error)
      alert('Failed to check out')
    } finally {
      setIsCheckingIn(false)
    }
  }

  const handleOrderSmoothie = async () => {
    if (!selectedRecipe) {
      alert('Please select a smoothie')
      return
    }

    const recipe = recipes.find(r => r.id === selectedRecipe)
    if (!recipe) return

    setIsOrdering(true)
    try {
      const response = await fetch('/api/members/smoothie-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          recipeId: recipe.id,
          recipeName: recipe.name,
          quantity: orderQuantity,
          price: recipe.sellingPrice * orderQuantity,
          notes: orderNotes
        })
      })

      if (response.ok) {
        setIsOrderDialogOpen(false)
        setSelectedRecipe('')
        setOrderQuantity(1)
        setOrderNotes('')
        fetchData()
        alert('Order placed successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to place order')
      }
    } catch (error) {
      console.error('Error placing order:', error)
      alert('Failed to place order')
    } finally {
      setIsOrdering(false)
    }
  }

  if (status === "loading" || isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Member Portal</h1>
            <p className="text-sm text-muted-foreground">Welcome, {session?.user?.name}</p>
          </div>
          <Button variant="outline" onClick={() => router.push('/auth/logout')}>
            <LogOut className="w-4 h-4 mr-2" />
            Sign Out
          </Button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        {/* Check-in Card */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="w-5 h-5" />
              Gym Check-In
            </CardTitle>
            <CardDescription>
              {isCheckedIn ? 'You are currently checked in' : 'Check in to track your gym visits'}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {isCheckedIn && currentCheckIn ? (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-green-600">
                  <CheckCircle2 className="w-5 h-5" />
                  <span className="font-medium">Checked in at {new Date(currentCheckIn.checkInTime).toLocaleTimeString()}</span>
                </div>
                <div className="flex items-center gap-2 text-muted-foreground">
                  <MapPin className="w-4 h-4" />
                  <span>Location: {currentCheckIn.location === 'main' ? 'Main Gym' : 'Fort George'}</span>
                </div>
                <Button onClick={handleCheckOut} disabled={isCheckingIn} className="w-full">
                  {isCheckingIn ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Checking out...
                    </>
                  ) : (
                    <>
                      <LogOut className="w-4 h-4 mr-2" />
                      Check Out
                    </>
                  )}
                </Button>
              </div>
            ) : (
              <Button onClick={handleCheckIn} disabled={isCheckingIn} className="w-full" size="lg">
                {isCheckingIn ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Checking in...
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    Check In
                  </>
                )}
              </Button>
            )}
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="history" className="space-y-4">
          <TabsList>
            <TabsTrigger value="history">
              <History className="w-4 h-4 mr-2" />
              Check-In History
            </TabsTrigger>
            <TabsTrigger value="smoothies">
              <Coffee className="w-4 h-4 mr-2" />
              Smoothie Orders
            </TabsTrigger>
          </TabsList>

          <TabsContent value="history" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Recent Check-Ins</CardTitle>
                <CardDescription>Your gym visit history</CardDescription>
              </CardHeader>
              <CardContent>
                {checkIns.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No check-in history yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {checkIns.map(checkIn => (
                      <div key={checkIn.id} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <Calendar className="w-4 h-4" />
                            <span className="font-medium">
                              {new Date(checkIn.checkInTime).toLocaleDateString()}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <Clock className="w-4 h-4" />
                            <span>
                              {new Date(checkIn.checkInTime).toLocaleTimeString()} - 
                              {checkIn.checkOutTime ? new Date(checkIn.checkOutTime).toLocaleTimeString() : 'Active'}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <MapPin className="w-4 h-4" />
                            <span>{checkIn.location === 'main' ? 'Main Gym' : 'Fort George'}</span>
                          </div>
                        </div>
                        <Badge variant={checkIn.checkOutTime ? 'secondary' : 'default'}>
                          {checkIn.checkOutTime ? 'Completed' : 'Active'}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="smoothies" className="space-y-4">
            <div className="flex justify-between items-center">
              <h2 className="text-lg font-semibold">Your Orders</h2>
              <Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Order Smoothie
                  </Button>
                </DialogTrigger>
                <DialogContent>
                  <DialogHeader>
                    <DialogTitle>Order a Smoothie</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Select Smoothie *</Label>
                      <Select value={selectedRecipe} onValueChange={setSelectedRecipe}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a smoothie" />
                        </SelectTrigger>
                        <SelectContent>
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
                        value={orderQuantity}
                        onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 1)}
                      />
                    </div>
                    <div>
                      <Label>Notes (optional)</Label>
                      <Input
                        value={orderNotes}
                        onChange={(e) => setOrderNotes(e.target.value)}
                        placeholder="Any special requests..."
                      />
                    </div>
                    <Button onClick={handleOrderSmoothie} disabled={isOrdering} className="w-full">
                      {isOrdering ? 'Placing Order...' : 'Place Order'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>

            <Card>
              <CardContent className="pt-6">
                {smoothieOrders.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    No smoothie orders yet
                  </div>
                ) : (
                  <div className="space-y-3">
                    {smoothieOrders.map(order => (
                      <div key={order.id} className="flex items-center justify-between p-4 bg-muted rounded-lg">
                        <div className="space-y-1">
                          <div className="font-medium">{order.recipeName}</div>
                          <div className="text-sm text-muted-foreground">
                            Qty: {order.quantity} • ${order.price}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {new Date(order.orderDate).toLocaleString()}
                          </div>
                        </div>
                        <Badge variant={
                          order.status === 'COMPLETED' ? 'default' :
                          order.status === 'PENDING' ? 'secondary' :
                          order.status === 'PREPARING' ? 'default' :
                          'secondary'
                        }>
                          {order.status}
                        </Badge>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </main>
    </div>
  )
}
