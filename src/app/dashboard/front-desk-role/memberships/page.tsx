"use client";

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import {
  Users,
  Plus,
  Mail,
  Calendar,
  DollarSign,
  Clock,
  CheckCircle2,
  XCircle,
  Crown,
  Zap,
  Edit,
  Trash2,
  User
} from 'lucide-react'
import FdrSidebar from '@/components/front-desk-role/fdr-sidebar'
import FDRProfileDropdown from '@/components/front-desk-role/fdr-profile-dropdown'
import { FDRThemeToggle } from '@/components/front-desk-role/fdr-theme-toggle'
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { cn } from '@/lib/utils'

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

interface Member {
  id: string
  firstName: string
  lastName: string
  email: string
  cellPhone?: string
  portraitPhoto?: string | null
  startDate: string
  endDate: string
  isActive: boolean
  hasPortalAccess: boolean
  membership: {
    id: string
    membershipType: string
    membershipSubtype: string
    price: number
    durationDays: number
    isVIP: boolean
  }
  user?: {
    id: string
    email: string
    name: string | null
    phone: string | null
    image: string | null
  }
}

const MEMBERSHIP_TYPES: { value: MembershipType; label: string; basePrice: number; regFee: number; duration: number; isVIP: boolean; icon: React.ReactNode }[] = [
  { value: 'DAY_PASS', label: 'Day Pass', basePrice: 20, regFee: 0, duration: 1, isVIP: false, icon: <Calendar size={16} /> },
  { value: 'WEEK_PASS', label: 'Week Pass', basePrice: 50, regFee: 0, duration: 7, isVIP: false, icon: <Calendar size={16} /> },
  { value: 'TWO_WEEKS_PASS', label: '2 Weeks Pass', basePrice: 100, regFee: 0, duration: 14, isVIP: false, icon: <Calendar size={16} /> },
  { value: 'ONE_MONTH', label: 'One Month', basePrice: 120, regFee: 200, duration: 30, isVIP: false, icon: <Calendar size={16} /> },
  { value: 'THREE_MONTHS', label: 'Three Months', basePrice: 360, regFee: 550, duration: 90, isVIP: false, icon: <Calendar size={16} /> },
  { value: 'ELECTRO', label: 'Electro Membership', basePrice: 135, regFee: 200, duration: 30, isVIP: false, icon: <Zap size={16} /> },
  { value: 'VIP', label: 'VIP Month', basePrice: 250, regFee: 200, duration: 30, isVIP: true, icon: <Crown size={16} /> },
]

const CARD = "bg-white border border-neutral-200 dark:bg-[#0b0c0d] dark:border-[#1e1e1e]"
const TILE = "bg-neutral-50 border border-neutral-200 dark:bg-[#0d0d0d] dark:border-[#1e1e1e]"
const TITLE = "text-neutral-900 dark:text-neutral-100"
const MUTED = "text-neutral-500 dark:text-neutral-400"

export default function MembershipsPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [members, setMembers] = useState<Member[]>([])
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

  // Member CRUD state
  const [isMemberDialogOpen, setIsMemberDialogOpen] = useState(false)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null)
  const [isDeletingMember, setIsDeletingMember] = useState(false)
  const [activeTab, setActiveTab] = useState<'memberships' | 'members'>('memberships')

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role === 'ADMIN') {
      router.push("/dashboard/admin")
    }
  }, [status, session, router])

  useEffect(() => {
    fetchMemberships()
    fetchMembers()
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

  const fetchMembers = async () => {
    try {
      const response = await fetch('/api/members')
      if (response.ok) {
        const data = await response.json()
        setMembers(data)
      }
    } catch (error) {
      console.error('Error fetching members:', error)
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

  const handleDeleteMember = async (memberId: string) => {
    if (!confirm('Are you sure you want to delete this member? This action cannot be undone.')) {
      return
    }

    setIsDeletingMember(true)
    try {
      const response = await fetch(`/api/members/${memberId}`, {
        method: 'DELETE'
      })

      if (response.ok) {
        alert('Member deleted successfully')
        fetchMembers()
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to delete member')
      }
    } catch (error) {
      console.error('Error deleting member:', error)
      alert('Failed to delete member')
    } finally {
      setIsDeletingMember(false)
    }
  }

  const currentPrice = calculatePrice(selectedType, groupSize, includesTrainerWaiver)
  const selectedMembership = MEMBERSHIP_TYPES.find(m => m.value === selectedType)
  
  const activeCount = memberships.filter(m => m.isActive).length
  const totalMembers = memberships.reduce((sum, m) => sum + m._count.members, 0)

  if (status === "loading" || isLoading) {
    return (
      <div className="flex min-h-screen">
        <FdrSidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="w-8 h-8 border-2 border-border border-t-transparent rounded-full animate-spin" />
        </div>
      </div>
    )
  }

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full overflow-hidden font-saprona bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
        <FdrSidebar />

        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <header className="h-16 shrink-0 flex items-center justify-between px-4 sm:px-6 border-b border-neutral-200 dark:border-[#1e1e1e] bg-white dark:bg-black">
            <div className="flex items-center gap-3">
              <SidebarTrigger className="sm:hidden" />
              <FDRThemeToggle />
              <FDRProfileDropdown />
            </div>
          </header>

          <main className="flex-1 overflow-y-auto p-3 sm:p-6">
            <div className="max-w-7xl mx-auto space-y-6">
              {/* Header */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-full border border-purple-800/40 bg-purple-950/40 flex items-center justify-center">
                    <Users size={20} className="text-purple-400" />
                  </div>
                  <div className="min-w-0">
                    <h1 className="text-2xl font-bold dark:text-neutral-100">Memberships</h1>
                    <p className="text-sm text-neutral-500 dark:text-neutral-400 mt-0.5">
                      Manage gym memberships and members
                    </p>
                  </div>
                </div>
                <div className="flex gap-2">
                  {activeTab === 'memberships' && (
                    <>
                      <Dialog open={isInviteDialogOpen} onOpenChange={setIsInviteDialogOpen}>
                        <DialogTrigger>
                          <Button variant="outline" className="gap-2">
                            <Mail size={16} />
                            Send Invite
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                          <DialogHeader>
                            <DialogTitle className="dark:text-neutral-100">Send Membership Invitation</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label className="dark:text-neutral-200">Select Membership *</Label>
                              <Select value={selectedMembershipId} onValueChange={setSelectedMembershipId}>
                                <SelectTrigger className="bg-neutral-100 dark:bg-[#1a1a1a] border-neutral-200 dark:border-white/10">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                                  {memberships.map(m => (
                                    <SelectItem key={m.id} value={m.id}>
                                      {m.membershipType.replace(/_/g, ' ')} - ${m.finalPrice}
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label className="dark:text-neutral-200">Member Email *</Label>
                              <Input
                                type="email"
                                value={inviteEmail}
                                onChange={(e) => setInviteEmail(e.target.value)}
                                placeholder="member@example.com"
                                className="bg-neutral-100 dark:bg-[#1a1a1a] border-neutral-200 dark:border-white/10"
                              />
                            </div>
                            <div>
                              <Label className="dark:text-neutral-200">Member Name (optional)</Label>
                              <Input
                                value={inviteName}
                                onChange={(e) => setInviteName(e.target.value)}
                                placeholder="John Doe"
                                className="bg-neutral-100 dark:bg-[#1a1a1a] border-neutral-200 dark:border-white/10"
                              />
                            </div>
                            <Button onClick={handleSendInvite} disabled={isInviting} className="w-full">
                              {isInviting ? 'Sending...' : 'Send Invitation'}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>

                      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
                        <DialogTrigger>
                          <Button className="gap-2">
                            <Plus size={16} />
                            Create Membership
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10 max-w-md">
                          <DialogHeader>
                            <DialogTitle className="dark:text-neutral-100">Create New Membership</DialogTitle>
                          </DialogHeader>
                          <div className="space-y-4">
                            <div>
                              <Label className="dark:text-neutral-200">Membership Type</Label>
                              <Select value={selectedType} onValueChange={(v) => setSelectedType(v as MembershipType)}>
                                <SelectTrigger className="bg-neutral-100 dark:bg-[#1a1a1a] border-neutral-200 dark:border-white/10">
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                                  {MEMBERSHIP_TYPES.map(type => (
                                    <SelectItem key={type.value} value={type.value}>
                                      <div className="flex items-center gap-2">
                                        {type.icon}
                                        {type.label} - ${type.basePrice}
                                      </div>
                                    </SelectItem>
                                  ))}
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label className="dark:text-neutral-200">Group Size</Label>
                              <Input
                                type="number"
                                min="1"
                                value={groupSize}
                                onChange={(e) => setGroupSize(parseInt(e.target.value) || 1)}
                                className="bg-neutral-100 dark:bg-[#1a1a1a] border-neutral-200 dark:border-white/10"
                              />
                              <p className="text-xs text-neutral-500 dark:text-neutral-400 mt-1">
                                {groupSize >= 2 && groupSize <= 3 && 'Group discount: $100 off registration fee'}
                                {groupSize >= 4 && 'Group discount: $150 off registration fee'}
                              </p>
                            </div>
                            <div className="flex items-center justify-between">
                              <Label className="dark:text-neutral-200">Trainer Registration Waiver</Label>
                              <div className="w-12 h-6 bg-neutral-200 dark:bg-neutral-700 rounded-full p-1 cursor-pointer" onClick={() => setIncludesTrainerWaiver(!includesTrainerWaiver)}>
                                <div className={cn("w-4 h-4 rounded-full transition-colors", includesTrainerWaiver ? "bg-purple-500 translate-x-6" : "bg-white translate-x-0")} />
                              </div>
                            </div>
                            <div>
                              <Label className="dark:text-neutral-200">Notes (optional)</Label>
                              <Textarea
                                value={notes}
                                onChange={(e) => setNotes(e.target.value)}
                                placeholder="Any additional notes..."
                                className="bg-neutral-100 dark:bg-[#1a1a1a] border-neutral-200 dark:border-white/10"
                              />
                            </div>
                            <Separator className="dark:bg-white/10" />
                            <div className="bg-neutral-100 dark:bg-[#111] p-4 rounded-lg">
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm dark:text-neutral-300">Base Price:</span>
                                <span className="font-medium dark:text-neutral-100">${selectedMembership?.basePrice}</span>
                              </div>
                              <div className="flex justify-between items-center mb-2">
                                <span className="text-sm dark:text-neutral-300">Registration Fee:</span>
                                <span className="font-medium dark:text-neutral-100">${includesTrainerWaiver ? 0 : selectedMembership?.regFee}</span>
                              </div>
                              {groupSize > 1 && (
                                <div className="flex justify-between items-center mb-2">
                                  <span className="text-sm dark:text-neutral-300">Group Discount:</span>
                                  <span className="font-medium text-emerald-600 dark:text-emerald-400">
                                    -${groupSize >= 2 && groupSize <= 3 ? 100 : groupSize >= 4 ? 150 : 0}
                                  </span>
                                </div>
                              )}
                              <Separator className="my-2 dark:bg-white/10" />
                              <div className="flex justify-between items-center">
                                <span className="font-semibold dark:text-neutral-100">Total:</span>
                                <span className="font-bold text-lg dark:text-neutral-100">${currentPrice}</span>
                              </div>
                            </div>
                            <Button onClick={handleCreateMembership} disabled={isCreating} className="w-full">
                              {isCreating ? 'Creating...' : 'Create Membership'}
                            </Button>
                          </div>
                        </DialogContent>
                      </Dialog>
                    </>
                  )}
                  {activeTab === 'members' && (
                    <Button
                      onClick={() => {
                        console.log('Add Member button clicked');
                        router.push('/dashboard/front-desk-role/members/add');
                      }}
                      className="gap-2"
                    >
                      <Plus size={16} />
                      Add Member
                    </Button>
                  )}
                </div>
              </div>

              {/* Tabs */}
              <div className="flex gap-2 border-b border-neutral-200 dark:border-[#1e1e1e]">
                <button
                  onClick={() => setActiveTab('memberships')}
                  className={cn(
                    "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px",
                    activeTab === 'memberships'
                      ? "border-purple-500 text-purple-600 dark:text-purple-400"
                      : "border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                  )}
                >
                  Memberships
                </button>
                <button
                  onClick={() => setActiveTab('members')}
                  className={cn(
                    "px-4 py-2 text-sm font-medium transition-colors border-b-2 -mb-px",
                    activeTab === 'members'
                      ? "border-purple-500 text-purple-600 dark:text-purple-400"
                      : "border-transparent text-neutral-500 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-neutral-200"
                  )}
                >
                  Members ({members.length})
                </button>
              </div>

              {/* Stats Cards */}
              {activeTab === 'memberships' && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className={cn(CARD, "rounded-xl p-4")}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-[#1a1a1a] flex items-center justify-center">
                        <Users size={18} className="text-neutral-600 dark:text-neutral-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold dark:text-neutral-100">{memberships.length}</p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Total Memberships</p>
                      </div>
                    </div>
                  </div>
                  <div className={cn(CARD, "rounded-xl p-4")}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-[#1a1a1a] flex items-center justify-center">
                        <CheckCircle2 size={18} className="text-neutral-600 dark:text-neutral-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold dark:text-neutral-100">{activeCount}</p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Active Memberships</p>
                      </div>
                    </div>
                  </div>
                  <div className={cn(CARD, "rounded-xl p-4")}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-[#1a1a1a] flex items-center justify-center">
                        <Users size={18} className="text-neutral-600 dark:text-neutral-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold dark:text-neutral-100">{totalMembers}</p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Total Members</p>
                      </div>
                    </div>
                  </div>
                  <div className={cn(CARD, "rounded-xl p-4")}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-neutral-100 dark:bg-[#1a1a1a] flex items-center justify-center">
                        <DollarSign size={18} className="text-neutral-600 dark:text-neutral-400" />
                      </div>
                      <div>
                        <p className="text-2xl font-bold dark:text-neutral-100">
                          ${memberships.reduce((sum, m) => sum + m.finalPrice, 0).toLocaleString()}
                        </p>
                        <p className="text-xs text-neutral-500 dark:text-neutral-400">Total Value</p>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* Members Grid */}
              {activeTab === 'members' && (
                <>
                  {members.length === 0 ? (
                    <div className={cn(CARD, "rounded-2xl p-12 text-center")}>
                      <div className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center mx-auto mb-4">
                        <User size={32} className="text-purple-600 dark:text-purple-400" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2 dark:text-neutral-100">No members yet</h3>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6 max-w-md mx-auto">
                        Add members to start managing gym memberships
                      </p>
                      <Button
                        onClick={() => {
                          console.log('Empty state Add Member button clicked');
                          router.push('/dashboard/front-desk-role/members/add');
                        }}
                        className="gap-2"
                      >
                        <Plus size={16} />
                        Add Member
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {members.map(member => (
                        <div key={member.id} className={cn(CARD, "rounded-2xl p-5 hover:border-purple-300 dark:hover:border-purple-800/40 transition-colors")}>
                          <div className="flex items-start justify-between mb-4">
                            <div className="flex items-center gap-3">
                              <div className="w-12 h-12 rounded-full bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center overflow-hidden">
                                {member.portraitPhoto || member.user?.image ? (
                                  <img src={member.portraitPhoto || member.user?.image || ''} alt="" className="w-full h-full object-cover" />
                                ) : (
                                  <User size={20} className="text-purple-600 dark:text-purple-400" />
                                )}
                              </div>
                              <div>
                                <h3 className="font-semibold dark:text-neutral-100">
                                  {member.firstName} {member.lastName}
                                </h3>
                                <p className="text-sm text-neutral-500 dark:text-neutral-400">{member.email}</p>
                              </div>
                            </div>
                            <Badge
                              variant={member.isActive ? 'default' : 'secondary'}
                              className={cn(
                                member.isActive
                                  ? "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/40"
                                  : "bg-neutral-100 text-neutral-600 border-neutral-300 dark:bg-white/10 dark:text-neutral-400 dark:border-white/20"
                              )}
                            >
                              {member.isActive ? 'Active' : 'Inactive'}
                            </Badge>
                          </div>

                          <div className="grid grid-cols-2 gap-3 mb-4">
                            <div className={cn(TILE, "rounded-lg p-3 text-center")}>
                              <Calendar size={14} className="mx-auto mb-1 text-neutral-500 dark:text-neutral-400" />
                              <p className="text-sm font-medium dark:text-neutral-100">
                                {new Date(member.startDate).toLocaleDateString()}
                              </p>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400">Start Date</p>
                            </div>
                            <div className={cn(TILE, "rounded-lg p-3 text-center")}>
                              <Clock size={14} className="mx-auto mb-1 text-neutral-500 dark:text-neutral-400" />
                              <p className="text-sm font-medium dark:text-neutral-100">
                                {new Date(member.endDate).toLocaleDateString()}
                              </p>
                              <p className="text-xs text-neutral-500 dark:text-neutral-400">End Date</p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 mb-4">
                            <span className="text-xs text-neutral-500 dark:text-neutral-400">Plan:</span>
                            <span className="text-sm font-medium dark:text-neutral-100">
                              {member.membership.membershipType.replace(/_/g, ' ')}
                            </span>
                            {member.membership.isVIP && (
                              <Badge className="bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/40 gap-1">
                                <Crown size={10} />
                                VIP
                              </Badge>
                            )}
                          </div>

                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              className="flex-1 gap-1"
                              onClick={() => router.push(`/dashboard/admin/members?memberId=${member.id}`)}
                            >
                              <Edit size={14} />
                              Edit
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              className="text-red-600 hover:text-red-700 dark:text-red-400 dark:hover:text-red-300"
                              onClick={() => handleDeleteMember(member.id)}
                              disabled={isDeletingMember}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </>
              )}

              {/* Memberships Grid */}
              {activeTab === 'memberships' && (
                <>
                  {memberships.length === 0 ? (
                    <div className={cn(CARD, "rounded-2xl p-12 text-center")}>
                      <div className="w-16 h-16 rounded-full bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center mx-auto mb-4">
                        <Users size={32} className="text-purple-600 dark:text-purple-400" />
                      </div>
                      <h3 className="text-xl font-semibold mb-2 dark:text-neutral-100">No memberships yet</h3>
                      <p className="text-sm text-neutral-500 dark:text-neutral-400 mb-6 max-w-md mx-auto">
                        Create your first membership to start managing gym memberships
                      </p>
                      <Button onClick={() => setIsCreateDialogOpen(true)} className="gap-2">
                        <Plus size={16} />
                        Create Membership
                      </Button>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {memberships.map(membership => {
                        const type = MEMBERSHIP_TYPES.find(t => t.value === membership.membershipType)
                        return (
                          <div key={membership.id} className={cn(CARD, "rounded-2xl p-5 hover:border-purple-300 dark:hover:border-purple-800/40 transition-colors")}>
                            <div className="flex items-start justify-between mb-4">
                              <div className="flex items-center gap-3">
                                <div className="w-12 h-12 rounded-lg bg-purple-100 dark:bg-purple-950/30 flex items-center justify-center">
                                  {type?.icon || <Users size={20} className="text-purple-600 dark:text-purple-400" />}
                                </div>
                                <div>
                                  <h3 className="font-semibold dark:text-neutral-100">
                                    {membership.membershipType.replace(/_/g, ' ')}
                                  </h3>
                                  <div className="flex items-center gap-2 mt-1">
                                    {membership.isVIP && (
                                      <Badge className="bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-950/60 dark:text-amber-400 dark:border-amber-800/40 gap-1">
                                        <Crown size={10} />
                                        VIP
                                      </Badge>
                                    )}
                                    {membership.includesElectro && (
                                      <Badge className="bg-yellow-100 text-yellow-700 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-400 dark:border-yellow-800/40 gap-1">
                                        <Zap size={10} />
                                        Electro
                                      </Badge>
                                    )}
                                  </div>
                                </div>
                              </div>
                              <Badge
                                variant={membership.isActive ? 'default' : 'secondary'}
                                className={cn(
                                  membership.isActive
                                    ? "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-400 dark:border-emerald-800/40"
                                    : "bg-neutral-100 text-neutral-600 border-neutral-300 dark:bg-white/10 dark:text-neutral-400 dark:border-white/20"
                                )}
                              >
                                {membership.isActive ? 'Active' : 'Inactive'}
                              </Badge>
                            </div>

                            <div className="grid grid-cols-3 gap-3 mb-4">
                              <div className={cn(TILE, "rounded-lg p-3 text-center")}>
                                <DollarSign size={14} className="mx-auto mb-1 text-neutral-500 dark:text-neutral-400" />
                                <p className="text-lg font-bold dark:text-neutral-100">${membership.finalPrice}</p>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400">Price</p>
                              </div>
                              <div className={cn(TILE, "rounded-lg p-3 text-center")}>
                                <Clock size={14} className="mx-auto mb-1 text-neutral-500 dark:text-neutral-400" />
                                <p className="text-lg font-bold dark:text-neutral-100">{membership.durationDays}</p>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400">Days</p>
                              </div>
                              <div className={cn(TILE, "rounded-lg p-3 text-center")}>
                                <Users size={14} className="mx-auto mb-1 text-neutral-500 dark:text-neutral-400" />
                                <p className="text-lg font-bold dark:text-neutral-100">{membership._count.members}</p>
                                <p className="text-xs text-neutral-500 dark:text-neutral-400">Members</p>
                              </div>
                            </div>

                            {membership.notes && (
                              <div className="p-3 bg-neutral-50 dark:bg-[#111] rounded-lg mb-4">
                                <p className="text-sm text-neutral-600 dark:text-neutral-400">{membership.notes}</p>
                              </div>
                            )}

                            <div className="flex gap-2">
                              <Button
                                variant="outline"
                                size="sm"
                                className="flex-1"
                                onClick={() => {
                                  setSelectedMembershipId(membership.id)
                                  setIsInviteDialogOpen(true)
                                }}
                              >
                                <Mail size={14} className="mr-1" />
                                Invite
                              </Button>
                            </div>
                          </div>
                        )
                      })}
                    </div>  
                  )}
                </>
              )}
            </div>
          </main>
        </div>
      </div>
    </SidebarProvider>
  )
}
