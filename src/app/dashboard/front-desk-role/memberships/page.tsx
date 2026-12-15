"use client"

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Users, Plus, Mail, Calendar, DollarSign, Clock, CheckCircle2, XCircle } from 'lucide-react'
import FDRSidebar from '@/components/front-desk-role/fdr-sidebar'

type MembershipType = 'DAY_PASS' | 'WEEK_PASS' | 'TWO_WEEKS_PASS' | 'ONE_MONTH' | 'THREE_MONTHS' | 'ELECTRO' | 'VIP'

interface Membership {
  id: string
  membershipType: MembershipType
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
  _count: { members: number }
}

const MEMBERSHIP_TYPES: { value: MembershipType; label: string; basePrice: number; regFee: number; duration: number; isVIP: boolean }[] = [
  { value: 'DAY_PASS', label: 'Day Pass', basePrice: 20, regFee: 0, duration: 1, isVIP: false },
  { value: 'WEEK_PASS', label: 'Week Pass', basePrice: 50, regFee: 0, duration: 7, isVIP: false },
  { value: 'TWO_WEEKS_PASS', label: '2 Weeks Pass', basePrice: 100, regFee: 0, duration: 14, isVIP: false },
  { value: 'ONE_MONTH', label: 'One Month', basePrice: 120, regFee: 200, duration: 30, isVIP: false },
  { value: 'THREE_MONTHS', label: 'Three Months', basePrice: 360, regFee: 550, duration: 90, isVIP: false },
  { value: 'ELECTRO', label: 'Electro Membership', basePrice: 135, regFee: 200, duration: 30, isVIP: false },
  { value: 'VIP', label: 'VIP Month', basePrice: 250, regFee: 200, duration: 30, isVIP: true },
]

export default function MembershipsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [isLoading, setIsLoading] = useState(true)
  
  // Create membership form state
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [selectedType, setSelectedType] = useState<MembershipType>('ONE_MONTH')
  const [groupSize, setGroupSize] = useState(1)
  const [includesTrainerWaiver, setIncludesTrainerWaiver] = useState(false)
  const [notes, setNotes] = useState('')
  const [isCreating, setIsCreating] = useState(false)

  // Invite member form state
  const [isInviteDialogOpen, setIsInviteDialogOpen] = useState(false)
  const [selectedMembershipId, setSelectedMembershipId] = useState('')
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [isInviting, setIsInviting] = useState(false)

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role === 'ADMIN') {
      router.push("/dashboard/admin")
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

  const calculatePrice = (type: MembershipType, groupSize: number, trainerWaiver: boolean) => {
    const membership = MEMBERSHIP_TYPES.find(m => m.value === type)
    if (!membership) return 0

    let groupDiscount = 0
    if (groupSize >= 2 && groupSize <= 3) {
      groupDiscount = 100
    } else if (groupSize >= 4) {
      groupDiscount = 150
    }

    const regFee = trainerWaiver ? 0 : membership.regFee
    return membership.basePrice + regFee - groupDiscount
  }

  const handleCreateMembership = async () => {
    setIsCreating(true)
    try {
      const response = await fetch('/api/memberships', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          membershipType: selectedType,
          membershipSubtype: selectedType === 'VIP' ? 'VIP_MONTH' : 'STANDARD',
          groupSize,
          includesTrainerWaiver: includesTrainerWaiver,
          notes
        })
      })

      if (response.ok) {
        setIsCreateDialogOpen(false)
        setNotes('')
        setGroupSize(1)
        setIncludesTrainerWaiver(false)
        fetchMemberships()
      } else {
        alert('Failed to create membership')
      }
    } catch (error) {
      console.error('Error creating membership:', error)
      alert('Failed to create membership')
    } finally {
      setIsCreating(false)
    }
  }

  const handleSendInvite = async () => {
    if (!inviteEmail || !selectedMembershipId) {
      alert('Please fill in all required fields')
      return
    }

    setIsInviting(true)
    try {
      const response = await fetch('/api/memberships/invite', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: inviteEmail,
          membershipId: selectedMembershipId,
          name: inviteName
        })
      })

      if (response.ok) {
        setIsInviteDialogOpen(false)
        setInviteEmail('')
        setInviteName('')
        setSelectedMembershipId('')
        alert('Invitation sent successfully!')
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to send invitation')
      }
    } catch (error) {
      console.error('Error sending invite:', error)
      alert('Failed to send invitation')
    } finally {
      setIsInviting(false)
    }
  }

  const currentPrice = calculatePrice(selectedType, groupSize, includesTrainerWaiver)
  const selectedMembership = MEMBERSHIP_TYPES.find(m => m.value === selectedType)

  if (status === "loading" || isLoading) {
    return (
      <div className="flex min-h-screen">
        <FDRSidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen bg-background">
      <FDRSidebar />
      <div className="flex-1 p-6">
        <div className="max-w-7xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h1 className="text-2xl font-bold text-foreground">Memberships</h1>
              <p className="text-sm text-muted-foreground">Manage gym memberships and send invitations</p>
            </div>
            <div className="flex gap-2">
              <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                <DialogTrigger asChild>
                  <Button>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Membership
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Create New Membership</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Membership Type</Label>
                      <Select value={selectedType} onValueChange={(v: MembershipType) => setSelectedType(v)}>
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {MEMBERSHIP_TYPES.map(type => (
                            <SelectItem key={type.value} value={type.value}>
                              {type.label} - ${type.basePrice}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Group Size</Label>
                      <Input
                        type="number"
                        min="1"
                        value={groupSize}
                        onChange={(e) => setGroupSize(parseInt(e.target.value) || 1)}
                      />
                      <p className="text-xs text-muted-foreground mt-1">
                        {groupSize >= 2 && groupSize <= 3 && 'Group discount: $100 off registration fee'}
                        {groupSize >= 4 && 'Group discount: $150 off registration fee'}
                      </p>
                    </div>
                    <div className="flex items-center justify-between">
                      <Label>Trainer Registration Waiver</Label>
                      <Switch
                        checked={includesTrainerWaiver}
                        onCheckedChange={setIncludesTrainerWaiver}
                      />
                    </div>
                    <div>
                      <Label>Notes (optional)</Label>
                      <Textarea
                        value={notes}
                        onChange={(e) => setNotes(e.target.value)}
                        placeholder="Any additional notes..."
                      />
                    </div>
                    <Separator />
                    <div className="bg-muted p-4 rounded-lg">
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm">Base Price:</span>
                        <span className="font-medium">${selectedMembership?.basePrice}</span>
                      </div>
                      <div className="flex justify-between items-center mb-2">
                        <span className="text-sm">Registration Fee:</span>
                        <span className="font-medium">${includesTrainerWaiver ? 0 : selectedMembership?.regFee}</span>
                      </div>
                      {groupSize > 1 && (
                        <div className="flex justify-between items-center mb-2">
                          <span className="text-sm">Group Discount:</span>
                          <span className="font-medium text-green-600">
                            -${groupSize >= 2 && groupSize <= 3 ? 100 : groupSize >= 4 ? 150 : 0}
                          </span>
                        </div>
                      )}
                      <Separator className="my-2" />
                      <div className="flex justify-between items-center">
                        <span className="font-semibold">Total:</span>
                        <span className="font-bold text-lg">${currentPrice}</span>
                      </div>
                    </div>
                    <Button onClick={handleCreateMembership} disabled={isCreating} className="w-full">
                      {isCreating ? 'Creating...' : 'Create Membership'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
              
              <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
                <DialogTrigger asChild>
                  <Button variant="outline">
                    <Mail className="w-4 h-4 mr-2" />
                    Send Invite
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-md">
                  <DialogHeader>
                    <DialogTitle>Send Membership Invitation</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div>
                      <Label>Select Membership *</Label>
                      <Select value={selectedMembershipId} onValueChange={setSelectedMembershipId}>
                        <SelectTrigger>
                          <SelectValue placeholder="Choose a membership" />
                        </SelectTrigger>
                        <SelectContent>
                          {memberships.map(m => (
                            <SelectItem key={m.id} value={m.id}>
                              {m.membershipType} - ${m.finalPrice}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Member Email *</Label>
                      <Input
                        type="email"
                        value={inviteEmail}
                        onChange={(e) => setInviteEmail(e.target.value)}
                        placeholder="member@example.com"
                      />
                    </div>
                    <div>
                      <Label>Member Name (optional)</Label>
                      <Input
                        value={inviteName}
                        onChange={(e) => setInviteName(e.target.value)}
                        placeholder="John Doe"
                      />
                    </div>
                    <Button onClick={handleSendInvite} disabled={isInviting} className="w-full">
                      {isInviting ? 'Sending...' : 'Send Invitation'}
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          <div className="grid gap-4">
            {memberships.length === 0 ? (
              <Card>
                <CardContent className="p-12 text-center">
                  <Users className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No memberships yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Create your first membership to get started
                  </p>
                  <Button onClick={() => setIsCreateDialogOpen(true)}>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Membership
                  </Button>
                </CardContent>
              </Card>
            ) : (
              memberships.map(membership => (
                <Card key={membership.id}>
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          {membership.membershipType.replace(/_/g, ' ')}
                          {membership.isVIP && <Badge variant="secondary">VIP</Badge>}
                          {membership.includesElectro && <Badge variant="secondary">Electro</Badge>}
                        </CardTitle>
                        <CardDescription className="flex items-center gap-4 mt-2">
                          <span className="flex items-center gap-1">
                            <DollarSign className="w-4 h-4" />
                            ${membership.finalPrice}
                          </span>
                          <span className="flex items-center gap-1">
                            <Clock className="w-4 h-4" />
                            {membership.durationDays} days
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-4 h-4" />
                            {membership._count.members} member{membership._count.members !== 1 ? 's' : ''}
                          </span>
                        </CardDescription>
                      </div>
                      <Badge variant={membership.isActive ? 'default' : 'secondary'}>
                        {membership.isActive ? 'Active' : 'Inactive'}
                      </Badge>
                    </div>
                  </CardHeader>
                  {membership.notes && (
                    <CardContent>
                      <p className="text-sm text-muted-foreground">{membership.notes}</p>
                    </CardContent>
                  )}
                </Card>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
