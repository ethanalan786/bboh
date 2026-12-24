"use client"

import { useState, useEffect, type ReactNode } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { LogOut, Plus, Loader2 } from 'lucide-react'

interface CheckIn {
  id: string; checkInTime: string; checkOutTime: string | null; location: string; notes: string | null
}
interface SmoothieOrder {
  id: string; recipeName: string; quantity: number; price: number; orderDate: string; status: string; notes: string | null
}
interface Recipe {
  id: string; name: string; sellingPrice: number; description: string | null
}
interface Named { id: string; name: string; description: string | null }
interface MemberProfile {
  id: string; firstName: string; lastName: string; dateOfBirth: string | null; gender: string | null
  keyFoBOrToken: string | null; portraitPhoto: string | null; email: string; cellPhone: string | null
  workPhone: string | null; trainerName: string | null; joiningDate: string; occupation: string | null
  organization: string | null; startDate: string; endDate: string; isActive: boolean
  membership: {
    id: string; membershipType: string; membershipSubtype: string; price: number; registrationFee: number
    finalPrice: number; durationDays: number; isVIP: boolean; includesElectro: boolean; includesTrainerWaiver: boolean
  }
  sourcePromotion: Named | null
  involvementType: Named | null
  referredByMember: { id: string; firstName: string; lastName: string; user: { email: string } } | null
  user: { id: string; email: string; name: string | null; phone: string | null; image: string | null }
  emergencyContactName: string | null; emergencyContactRelationship: string | null
  emergencyContactPhone: string | null; emergencyContactEmail: string | null
  medicalConditions: string | null
}

const primary = 'h-12 rounded-full bg-[#0F6B4F] px-7 font-semibold text-white hover:bg-[#0B5640] hover:text-white dark:bg-[#5FD3A8] dark:text-[#08241A] dark:hover:bg-[#7FDFBB] dark:hover:text-[#08241A]'
const line = 'border-[#E3E9E6] dark:border-[#28322E]'
const surface = `${line} bg-white dark:bg-[#171E1B]`
const card = `scroll-mt-6 rounded-[20px] border p-5 sm:p-7 ${surface}`
const muted = 'text-[#5C6B64] dark:text-[#9DADA5]'
const accent = 'text-[#0F6B4F] dark:text-[#5FD3A8]'
const soft = 'bg-[#E7F3EE] dark:bg-[#1D3229]'
const page = 'bg-[#F6F8F7] text-[#14201B] dark:bg-[#0F1412] dark:text-[#EEF4F1]'
const field = `${surface} text-[#14201B] dark:text-[#EEF4F1]`
const EXPIRY_WARNING_DAYS = 7
const links = [['home', 'Home'], ['visits', 'Visits'], ['smoothies', 'Smoothies'], ['profile', 'Profile']]
const formatDate = (d: string | null) => (d ? new Date(d).toLocaleDateString() : '—')
const formatTime = (d: string) => new Date(d).toLocaleTimeString()
const formatType = (t: string) => t.replace(/_/g, ' ').toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase())
const locationName = (l: string) => (l === 'main' ? 'Main Gym' : 'Fort George')

function Fields({ items }: { items: [string, ReactNode][] }) {
  return (
    <dl className="grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
      {items.map(([label, value]) => (
        <div key={label} className={`border-t py-3 ${line}`}>
          <dt className={`text-[13px] ${muted}`}>{label}</dt>
          <dd className="break-words text-sm font-bold">{value || '—'}</dd>
        </div>
      ))}
    </dl>
  )
}

function Pill({ warn, children }: { warn?: boolean; children: ReactNode }) {
  return (
    <span className={`whitespace-nowrap rounded-full px-3 py-1 text-xs font-bold ${warn ? 'bg-[#FFF3DC] text-[#8A5300] dark:bg-[#352914] dark:text-[#FFC76B]' : `${soft} ${accent}`}`}>
      {children}
    </span>
  )
}

function Row({ title, sub, pill }: { title: string; sub: string; pill: ReactNode }) {
  return (
    <li className={`flex items-center justify-between gap-3 border-t py-3 ${line}`}>
      <div>
        <p className="text-sm font-bold">{title}</p>
        <p className={`text-[13px] ${muted}`}>{sub}</p>
      </div>
      {pill}
    </li>
  )
}

function Gate({ title, text, action, onClick }: { title: string; text: string; action: string; onClick: () => void }) {
  return (
    <div className={`flex min-h-screen items-center justify-center p-4 ${page}`}>
      <div className={`w-full max-w-sm text-center ${card}`}>
        <h1 className="text-xl font-extrabold">{title}</h1>
        <p className={`mb-6 mt-2 text-sm ${muted}`}>{text}</p>
        <Button onClick={onClick} className={`w-full ${primary}`}>{action}</Button>
      </div>
    </div>
  )
}

export default function MemberPortalPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [memberInfo, setMemberInfo] = useState<MemberProfile | null>(null)
  const [checkIns, setCheckIns] = useState<CheckIn[]>([])
  const [smoothieOrders, setSmoothieOrders] = useState<SmoothieOrder[]>([])
  const [recipes, setRecipes] = useState<Recipe[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isCheckedIn, setIsCheckedIn] = useState(false)
  const [currentCheckIn, setCurrentCheckIn] = useState<CheckIn | null>(null)
  const [isCheckingIn, setIsCheckingIn] = useState(false)
  const [isOrderDialogOpen, setIsOrderDialogOpen] = useState(false)
  const [selectedRecipe, setSelectedRecipe] = useState('')
  const [orderQuantity, setOrderQuantity] = useState(1)
  const [orderNotes, setOrderNotes] = useState('')
  const [isOrdering, setIsOrdering] = useState(false)

  useEffect(() => {
    if (status === 'unauthenticated') setIsLoading(false)
  }, [status])

  useEffect(() => {
    if (status === 'authenticated') {
      if (session?.user?.role !== 'MEMBER') {
        router.push('/auth/member-login')
        return
      }
      fetchData()
    }
  }, [status, session, router])

  const fetchData = async () => {
    try {
      const [profileRes, checkInRes, historyRes, ordersRes, recipesRes] = await Promise.all([
        fetch('/api/members/profile'),
        fetch('/api/members/check-in'),
        fetch('/api/members/check-in/history'),
        fetch('/api/members/smoothie-orders'),
        fetch('/api/recipes/public')
      ])
      if (profileRes.ok) setMemberInfo(await profileRes.json())
      if (checkInRes.ok) {
        const data = await checkInRes.json()
        setIsCheckedIn(data.checkedIn)
        setCurrentCheckIn(data.checkIn)
      }
      if (historyRes.ok) setCheckIns(await historyRes.json())
      if (ordersRes.ok) setSmoothieOrders(await ordersRes.json())
      if (recipesRes.ok) setRecipes(await recipesRes.json())
    } catch (error) {
      console.error('Error fetching data:', error)
    } finally {
      setIsLoading(false)
    }
  }

  const toggleCheckIn = async () => {
    const out = isCheckedIn
    const failed = `Failed to check ${out ? 'out' : 'in'}`
    setIsCheckingIn(true)
    try {
      const response = await fetch(
        '/api/members/check-in',
        out
          ? { method: 'PUT' }
          : { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ location: 'main' }) }
      )
      if (response.ok) await fetchData()
      else alert((await response.json()).error || failed)
    } catch (error) {
      console.error(failed, error)
      alert(failed)
    } finally {
      setIsCheckingIn(false)
    }
  }

  const handleOrderSmoothie = async () => {
    if (!selectedRecipe) {
      alert('Please select a smoothie')
      return
    }
    const recipe = recipes.find((r) => r.id === selectedRecipe)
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
        alert((await response.json()).error || 'Failed to place order')
      }
    } catch (error) {
      console.error('Error placing order:', error)
      alert('Failed to place order')
    } finally {
      setIsOrdering(false)
    }
  }

  if (status === 'loading' || isLoading) {
    return (
      <div className={`flex min-h-screen items-center justify-center ${page}`}>
        <Loader2 className={`h-6 w-6 animate-spin ${accent}`} />
      </div>
    )
  }

  if (status === 'unauthenticated') {
    return <Gate title="Member Portal" text="Please sign in to access your member portal" action="Sign In" onClick={() => router.push('/auth/member-login')} />
  }

  if (status === 'authenticated' && session?.user?.role !== 'MEMBER') {
    return <Gate title="Access Denied" text="This portal is for members only. Staff should use the staff login." action="Go to Staff Login" onClick={() => router.push('/auth/login')} />
  }

  const m = memberInfo
  const photo = m?.portraitPhoto || m?.user.image
  const firstName = m?.firstName || session?.user?.name?.split(' ')[0] || 'Member'
  const hour = new Date().getHours()
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening'
  const daysLeft = m ? Math.ceil((new Date(m.endDate).getTime() - Date.now()) / 86400000) : 0
  const membershipStatus = !m ? '' : !m.isActive ? 'Inactive' : new Date(m.endDate) < new Date() ? 'Expired' : daysLeft <= EXPIRY_WARNING_DAYS ? 'Expiring soon' : 'Active'
  const used = m ? Math.min(100, Math.max(0, 100 - (daysLeft / (m.membership.durationDays || 1)) * 100)) : 0
  const warn = membershipStatus !== 'Active'
  const lastVisit = checkIns.find((c) => c.checkOutTime)

  return (
    <div className={`min-h-screen pb-20 sm:pb-0 ${page}`}>
      <header className={`border-b ${surface}`}>
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:gap-4 sm:px-6">
          <span className={`text-base sm:text-lg font-extrabold ${accent}`}>Member Portal</span>
          <div className="flex items-center gap-2">
            {photo ? (
              <img src={photo} alt="Profile" className="h-10 w-10 sm:h-11 sm:w-11 rounded-full object-cover" />
            ) : (
              <div className={`flex h-10 w-10 sm:h-11 sm:w-11 items-center justify-center rounded-full font-extrabold text-sm sm:text-base ${soft} ${accent}`}>{firstName.charAt(0)}</div>
            )}
            <Button variant="ghost" size="icon" aria-label="Sign out" className="h-9 w-9 sm:h-10 sm:w-10 rounded-full hover:bg-[#E7F3EE] hover:text-[#0F6B4F] dark:hover:bg-[#1D3229] dark:hover:text-[#5FD3A8]" onClick={() => router.push('/auth/logout')}>
              <LogOut className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </header>

      <main id="home" className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-4 sm:gap-6 sm:px-6 sm:py-9">
        <div>
          <p className={`text-xs sm:text-[13px] ${muted}`}>{new Date().toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1 className="text-xl sm:text-2xl lg:text-4xl font-extrabold tracking-tight">{greeting}, {firstName}</h1>
        </div>

        <div className="grid gap-4 sm:gap-6 lg:grid-cols-5">
          <section className={`flex flex-col items-start justify-between gap-4 sm:gap-5 lg:col-span-3 ${card}`}>
            <Pill>{isCheckedIn ? 'Checked in' : 'Not checked in'}</Pill>
            <div className="flex-1">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold tracking-tight">{isCheckedIn ? 'Enjoy your workout' : 'Ready to train?'}</h2>
              <p className={`text-xs sm:text-[13px] ${muted} mt-1`}>
                {isCheckedIn && currentCheckIn
                  ? `Since ${formatTime(currentCheckIn.checkInTime)} at ${locationName(currentCheckIn.location)}`
                  : lastVisit ? `Last visit ${formatDate(lastVisit.checkInTime)}` : 'Check in to track your gym visits'}
              </p>
            </div>
            {isCheckedIn ? (
              <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
                <Button onClick={toggleCheckIn} disabled={isCheckingIn} className={`flex-1 sm:flex-none h-11 sm:h-12 text-sm sm:text-base ${primary}`}>
                  {isCheckingIn && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Check out
                </Button>
                <Button onClick={toggleCheckIn} disabled={isCheckingIn} variant="outline" className={`flex-1 sm:flex-none h-11 sm:h-12 text-sm sm:text-base ${field}`}>
                  {isCheckingIn && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  End Session
                </Button>
              </div>
            ) : (
              <Button onClick={toggleCheckIn} disabled={isCheckingIn} className={`w-full h-11 sm:h-12 sm:w-60 text-sm sm:text-base ${primary}`}>
                {isCheckingIn && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Check in
              </Button>
            )}
          </section>

          {m && (
            <section className={`flex flex-col justify-between gap-3 sm:gap-4 lg:col-span-2 ${card}`}>
              <div className="flex items-center justify-between">
                <h2 className="text-[15px] sm:text-[17px] font-bold">Membership</h2>
                <Pill warn={warn}>{membershipStatus}</Pill>
              </div>
              <p className="font-bold"><span className="text-4xl sm:text-5xl font-extrabold">{m.isActive ? Math.max(0, daysLeft) : 0}</span> <span className="text-sm sm:text-base">{daysLeft === 1 ? 'day' : 'days'} left</span></p>
              <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-[#E3E9E6] dark:bg-[#28322E]">
                <div className={`h-full ${warn ? 'bg-[#8A5300] dark:bg-[#FFC76B]' : 'bg-[#0F6B4F] dark:bg-[#5FD3A8]'}`} style={{ width: `${used}%` }} />
              </div>
              <p className={`text-xs sm:text-[13px] ${muted}`}>{formatType(m.membership.membershipType)}, {formatType(m.membership.membershipSubtype)}. Valid until {formatDate(m.endDate)}.</p>
            </section>
          )}
        </div>

        <div className="grid items-start gap-4 sm:gap-6 lg:grid-cols-2">
          <section id="visits" className={card}>
            <h2 className="mb-2 text-[15px] sm:text-[17px] font-bold">Recent check-ins</h2>
            {checkIns.length === 0 && <p className={`py-4 text-sm ${muted}`}>No check-ins yet. Your visits will appear here.</p>}
            <ul className="max-h-64 sm:max-h-80 overflow-y-auto">
              {checkIns.map((c) => (
                <Row key={c.id} title={formatDate(c.checkInTime)}
                  sub={`${formatTime(c.checkInTime)} to ${c.checkOutTime ? formatTime(c.checkOutTime) : 'now'}, ${locationName(c.location)}`}
                  pill={<Pill>{c.checkOutTime ? 'Completed' : 'Active'}</Pill>} />
              ))}
            </ul>
          </section>

          <section id="smoothies" className={card}>
            <h2 className="mb-2 text-[15px] sm:text-[17px] font-bold">Smoothie orders</h2>
            {smoothieOrders.length === 0 && <p className={`py-4 text-sm ${muted}`}>No smoothie orders yet</p>}
            <ul className="max-h-48 sm:max-h-64 overflow-y-auto">
              {smoothieOrders.map((o) => (
                <Row key={o.id} title={o.recipeName}
                  sub={`Qty ${o.quantity}, $${o.price}, ${formatDate(o.orderDate)}`}
                  pill={<Pill warn={o.status === 'PENDING' || o.status === 'PREPARING'}>{formatType(o.status)}</Pill>} />
              ))}
            </ul>
            <Button className={`mt-3 w-full h-11 sm:h-12 text-sm sm:text-base ${primary}`} onClick={() => setIsOrderDialogOpen(true)}>
              <Plus className="mr-2 h-4 w-4" />
              Order smoothie
            </Button>
          </section>
        </div>

        {m && (
          <section id="profile" className={card}>
            <h2 className="mb-2 text-[15px] sm:text-[17px] font-bold">Your details</h2>
            <Fields items={[
              ['Contact number', m.cellPhone || m.user.phone],
              ['Work phone', m.workPhone],
              ['Joining date', formatDate(m.joiningDate)],
              ['Trainer', m.trainerName],
              ['Occupation', m.occupation],
              ['Organization', m.organization],
              ['Involvement type', m.involvementType?.name],
              ['Source promotion', m.sourcePromotion?.name],
              ['Referred by', m.referredByMember && `${m.referredByMember.firstName} ${m.referredByMember.lastName} (${m.referredByMember.user.email})`]
            ]} />
            <details className="mt-3">
              <summary className={`cursor-pointer py-2 text-sm font-bold ${accent}`}>More details</summary>
              <Fields items={[
                ['First name', m.firstName],
                ['Last name', m.lastName],
                ['Date of birth', formatDate(m.dateOfBirth)],
                ['Gender', m.gender],
                ['Email', m.email || m.user.email],
                ['VIP', m.membership.isVIP ? 'Yes' : 'No'],
                ['Price paid', `$${m.membership.finalPrice}`],
                ['Registration fee', `$${m.membership.registrationFee}`],
                ['Start date', formatDate(m.startDate)],
                ['Duration', `${m.membership.durationDays} days`],
                ['Key FOB/Token', m.keyFoBOrToken],
                ['Electro access', m.membership.includesElectro ? 'Included' : 'No'],
                ['Trainer waiver', m.membership.includesTrainerWaiver ? 'Included' : 'No'],
                ['Emergency contact', m.emergencyContactName],
                ['Relationship', m.emergencyContactRelationship],
                ['Emergency phone', m.emergencyContactPhone],
                ['Emergency email', m.emergencyContactEmail],
                ['Medical conditions', m.medicalConditions || 'None specified']
              ]} />
            </details>
          </section>
        )}
      </main>

      <nav className={`fixed inset-x-0 bottom-0 flex justify-around border-t pb-[env(safe-area-inset-bottom)] sm:hidden ${surface}`}>
        {links.map(([id, label]) => (
          <a key={id} href={`#${id}`} className={`flex flex-col items-center px-3 py-2 text-xs font-bold active:text-[#0F6B4F] dark:active:text-[#5FD3A8] ${muted}`}>
            <span className="text-lg mb-0.5">{id === 'home' && '🏠' || id === 'visits' && '📍' || id === 'smoothies' && '🥤' || id === 'profile' && '👤'}</span>
            {label}
          </a>
        ))}
      </nav>

      <Dialog open={isOrderDialogOpen} onOpenChange={setIsOrderDialogOpen}>
        <DialogContent className={`mx-4 w-full max-w-md ${field}`}>
          <DialogHeader>
            <DialogTitle>Order a smoothie</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-1.5">
              <Label>Smoothie *</Label>
              <Select value={selectedRecipe} onValueChange={(v) => setSelectedRecipe(v ?? '')}>
                <SelectTrigger className={`w-full ${field}`}>
                  <SelectValue>{recipes.find((r) => r.id === selectedRecipe)?.name ?? 'Choose a smoothie'}</SelectValue>
                </SelectTrigger>
                <SelectContent className={field}>
                  {recipes.map((r) => (
                    <SelectItem key={r.id} value={r.id} className="focus:bg-[#E7F3EE] focus:text-[#0F6B4F] dark:focus:bg-[#1D3229] dark:focus:text-[#5FD3A8]">{r.name} - ${r.sellingPrice}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="qty">Quantity</Label>
              <Input id="qty" type="number" min="1" className={field} value={orderQuantity} onChange={(e) => setOrderQuantity(parseInt(e.target.value) || 1)} />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="notes">Notes (optional)</Label>
              <Input id="notes" className={field} value={orderNotes} onChange={(e) => setOrderNotes(e.target.value)} placeholder="Any special requests..." />
            </div>
            <Button onClick={handleOrderSmoothie} disabled={isOrdering} className={`w-full h-11 sm:h-12 text-sm sm:text-base ${primary}`}>
              {isOrdering ? 'Placing Order...' : 'Place Order'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}