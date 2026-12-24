"use client"

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { format, parse } from 'date-fns'
import { ArrowLeft, Calendar as CalendarIcon, Camera, Check, Plus, X, Shield } from 'lucide-react'
import FdrSidebar from '@/components/front-desk-role/fdr-sidebar'
import FDRProfileDropdown from '@/components/front-desk-role/fdr-profile-dropdown'
import { FDRThemeToggle } from '@/components/front-desk-role/fdr-theme-toggle'
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Separator } from '@/components/ui/separator'
import { Calendar } from '@/components/ui/calendar'
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover'
import { cn } from '@/lib/utils'

interface Membership {
  id: string
  membershipType: string
  membershipSubtype: string
  price: number
  durationDays: number
  isVIP: boolean
}

interface Option {
  id: string
  name: string
  isActive: boolean
}

const SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'contact', label: 'Contact' },
  { id: 'emergency', label: 'Emergency' },
  { id: 'background', label: 'Background' },
  { id: 'membership', label: 'Membership' },
]

const CARD = "bg-white border border-neutral-200 dark:bg-[#0b0c0d] dark:border-[#1e1e1e]"
const TILE = "bg-neutral-50 border border-neutral-200 dark:bg-[#0d0d0d] dark:border-[#1e1e1e]"
const TITLE = "text-neutral-900 dark:text-neutral-100"
const MUTED = "text-neutral-500 dark:text-neutral-400"
const FIELD = "h-10 w-full bg-neutral-100 text-neutral-900 border border-neutral-200 dark:bg-[#1a1a1a] dark:text-neutral-100 dark:border-[#242424] rounded-lg px-3 py-2 text-[13px] outline-none focus:border-[#668e2b] focus:ring-1 focus:ring-[#668e2b] transition-colors"

function Section({ id, title, description, children }: {
  id: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-6 border-b border-neutral-200 dark:border-[#1e1e1e] py-10 first:pt-0 last:border-b-0">
      <div className="mb-6">
        <h2 className={cn("text-base font-semibold tracking-tight", TITLE)}>{title}</h2>
        <p className={cn("mt-1 text-sm", MUTED)}>{description}</p>
      </div>
      <div className="grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-6">{children}</div>
    </section>
  )
}

function Field({ label, htmlFor, required, className, children }: {
  label: string
  htmlFor?: string
  required?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn('min-w-0 space-y-2 sm:col-span-3', className)}>
      <Label htmlFor={htmlFor} className="text-[13px] font-medium dark:text-neutral-200">
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
    </div>
  )
}

export default function AddMemberPage() {
  const { data: session, status } = useSession()
  const router = useRouter()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [emailError, setEmailError] = useState<string | null>(null)
  const [emailInfo, setEmailInfo] = useState<string | null>(null)
  const [isCheckingEmail, setIsCheckingEmail] = useState(false)
  const [memberships, setMemberships] = useState<Membership[]>([])
  const [sourcePromotions, setSourcePromotions] = useState<Option[]>([])
  const [involvementTypes, setInvolvementTypes] = useState<Option[]>([])
  const [tags, setTags] = useState<string[]>([])
  const [newTag, setNewTag] = useState('')
  const [portraitPhoto, setPortraitPhoto] = useState<string | null>(null)

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    dateOfBirth: null as Date | null,
    gender: '',
    keyFoBOrToken: '',
    notes: '',
    email: '',
    cellPhone: '',
    workPhone: '',
    club: '',
    street: '',
    city: '',
    postalCode: '',
    suburb: '',
    sourcePromotionId: '',
    trainerName: '',
    joiningDate: new Date(),
    occupation: '',
    organization: '',
    involvementTypeId: '',
    emergencyContactName: '',
    emergencyContactRelationship: '',
    emergencyContactPhone: '',
    emergencyContactEmail: '',
    medicalConditions: '',
    membershipId: '',
    hasPortalAccess: false
  })

  // Debounced email check
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (formData.email && formData.email.includes('@')) {
        setIsCheckingEmail(true)
        try {
          const response = await fetch(`/api/members/check-email?email=${encodeURIComponent(formData.email)}`)
          const data = await response.json()
          if (data.exists) {
            if (data.userType === 'staff') {
              setEmailError('This email is already registered as a staff account')
            } else {
              setEmailError('This email is already registered as a member')
            }
            setEmailInfo(null)
          } else if (data.isMemberUser) {
            setEmailError(null)
            setEmailInfo('User account exists. Creating a membership will link to this account.')
          } else {
            setEmailError(null)
            setEmailInfo(null)
          }
        } catch (error) {
          // Ignore check errors
        } finally {
          setIsCheckingEmail(false)
        }
      } else {
        setEmailError(null)
        setEmailInfo(null)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [formData.email])

  const setField = <K extends keyof typeof formData>(key: K, value: (typeof formData)[K]) =>
    setFormData((prev) => ({ ...prev, [key]: value }))

  type TextKey = Exclude<keyof typeof formData, 'dateOfBirth' | 'joiningDate' | 'hasPortalAccess'>

  // Shared props for text inputs and textareas
  const bind = (key: TextKey) => ({
    id: key,
    value: formData[key],
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setField(key, e.target.value),
  })

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role === 'ADMIN') {
      router.push("/dashboard/admin")
    }
  }, [status, session, router])

  useEffect(() => {
    const load = async <T,>(url: string, onData: (data: T) => void) => {
      try {
        const response = await fetch(url)
        if (response.ok) onData(await response.json())
      } catch (error) {
        console.error(`Error fetching ${url}:`, error)
      }
    }

    load<Membership[]>('/api/memberships', setMemberships)
    load<Option[]>('/api/settings/source-promotions', setSourcePromotions)
    load<Option[]>('/api/settings/involvement-types', setInvolvementTypes)
  }, [])

  const handleAddTag = () => {
    const tag = newTag.trim()
    if (tag && !tags.includes(tag)) {
      setTags([...tags, tag])
      setNewTag('')
    }
  }

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = '' // lets the same file be picked again after removing it
    if (!file) return

    if (file.size > 5 * 1024 * 1024) {
      alert('Image size must be less than 5MB')
      return
    }
    if (!file.type.startsWith('image/')) {
      alert('Please select a valid image file')
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => setPortraitPhoto(reader.result as string)
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError(null)
    setEmailError(null)

    // Prevent submission if email has an error
    if (emailError) {
      setError('Please fix the email error before submitting')
      return
    }

    setIsSaving(true)

    try {
      const response = await fetch('/api/members', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...formData, tags, portraitPhoto, hasPortalAccess: formData.hasPortalAccess })
      })

      if (response.ok) {
        router.push('/dashboard/front-desk-role/memberships')
      } else {
        const errorData = await response.json()
        setError(errorData.error || 'Failed to create member')
      }
    } catch (error) {
      console.error('Error creating member:', error)
      setError('Failed to create member. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  if (status === "loading") {
    return (
      <SidebarProvider>
        <FdrSidebar />
        <div className="flex-1 flex items-center justify-center">
          <div className="h-6 w-6 animate-spin rounded-full border-2 border-neutral-900 dark:border-white border-t-transparent" />
        </div>
      </SidebarProvider>
    )
  }

  // Which sections have their required fields filled in
  const completed: Record<string, boolean> = {
    profile: Boolean(formData.firstName.trim() && formData.lastName.trim()),
    contact: Boolean(formData.email.trim()),
    membership: Boolean(formData.membershipId),
  }
  const requiredDone = Object.values(completed).filter(Boolean).length
  const requiredTotal = Object.keys(completed).length
  const fullName = `${formData.firstName} ${formData.lastName}`.trim()
  const initials = `${formData.firstName.charAt(0)}${formData.lastName.charAt(0)}`.toUpperCase()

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

          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
            <div className="mx-auto w-full max-w-5xl flex-1 px-5 py-8 sm:px-8 sm:py-10">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => router.back()}
                className="-ml-3 mb-4 text-muted-foreground"
              >
                <ArrowLeft className="mr-1.5 h-4 w-4" />
                Back
              </Button>
              <h1 className={cn("text-3xl font-semibold tracking-tight", TITLE)}>New member</h1>
              <p className={cn("mt-2 text-sm", MUTED)}>
                Only name, email and membership plan are needed to get started.
              </p>

              <div className="mt-10 grid gap-10 lg:grid-cols-[220px_minmax(0,1fr)] lg:gap-16">
                {/* Summary rail */}
                <aside className="lg:sticky lg:top-6 lg:self-start">
                  <div className="flex items-center gap-4 lg:flex-col lg:items-start">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      aria-label="Upload portrait photo"
                      className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border border-neutral-200 dark:border-[#1e1e1e] bg-neutral-100 dark:bg-[#1a1a1a] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#668e2b] focus-visible:ring-offset-2"
                    >
                      {portraitPhoto ? (
                        <img src={portraitPhoto} alt="" className="h-full w-full object-cover" />
                      ) : initials ? (
                        <span className={cn("text-xl font-medium", MUTED)}>{initials}</span>
                      ) : (
                        <Camera className="h-6 w-6 text-neutral-400 dark:text-neutral-600" />
                      )}
                      <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                        <Camera className="h-5 w-5" />
                      </span>
                    </button>
                    <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    <div className="min-w-0">
                      <p className={cn("truncate text-sm font-medium", TITLE)}>{fullName || 'Unnamed member'}</p>
                      {portraitPhoto ? (
                        <button type="button" onClick={() => setPortraitPhoto(null)} className="mt-1 text-xs text-destructive hover:underline">
                          Remove photo
                        </button>
                      ) : (
                        <p className={cn("mt-1 text-xs", MUTED)}>Photo up to 5MB</p>
                      )}
                    </div>
                  </div>

                  <nav aria-label="Form sections" className="mt-8 hidden border-t border-neutral-200 dark:border-[#1e1e1e] pt-4 lg:block">
                    {SECTIONS.map(({ id, label }) => (
                      <a
                        key={id}
                        href={`#${id}`}
                        className="flex items-center justify-between rounded-md py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
                      >
                        {label}
                        {id in completed && (
                          completed[id]
                            ? <Check className="h-4 w-4 text-foreground" aria-label="Complete" />
                            : <span className="mr-1 h-1.5 w-1.5 rounded-full bg-muted-foreground/40" aria-label="Required" />
                        )}
                      </a>
                    ))}
                  </nav>
                </aside>

                {/* Form */}
                <div className="min-w-0">
                  <Section id="profile" title="Profile" description="The basics about this person.">
                    <Field label="First name" htmlFor="firstName" required>
                      <Input {...bind('firstName')} className={FIELD} required />
                    </Field>
                    <Field label="Last name" htmlFor="lastName" required>
                      <Input {...bind('lastName')} className={FIELD} required />
                    </Field>
                    <Field label="Date of birth" htmlFor="dateOfBirth">
                      <Input
                        id="dateOfBirth"
                        type="date"
                        className={FIELD}
                        max={format(new Date(), 'yyyy-MM-dd')}
                        value={formData.dateOfBirth ? format(formData.dateOfBirth, 'yyyy-MM-dd') : ''}
                        onChange={(e) =>
                          setField('dateOfBirth', e.target.value ? parse(e.target.value, 'yyyy-MM-dd', new Date()) : null)
                        }
                      />
                    </Field>
                    <Field label="Gender" htmlFor="gender">
                      <Select value={formData.gender} onValueChange={(value) => setField('gender', value)}>
                        <SelectTrigger id="gender" className={FIELD}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                          <SelectItem value="male">Male</SelectItem>
                          <SelectItem value="female">Female</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                          <SelectItem value="prefer-not-to-say">Prefer not to say</SelectItem>
                        </SelectContent>
                      </Select>
                    </Field>
                  </Section>

                  <Section id="contact" title="Contact" description="How to reach them and where they live.">
                    <Field label="Email" htmlFor="email" required className="sm:col-span-6">
                      <Input {...bind('email')} type="email" className={FIELD} placeholder="name@example.com" required />
                      {emailError && <p className="mt-1 text-sm text-destructive">{emailError}</p>}
                      {emailInfo && <p className={cn("mt-1 text-sm", MUTED)}>{emailInfo}</p>}
                    </Field>
                    <Field label="Cell phone" htmlFor="cellPhone">
                      <Input {...bind('cellPhone')} type="tel" className={FIELD} placeholder="+1 (555) 000-0000" />
                    </Field>
                    <Field label="Work phone" htmlFor="workPhone">
                      <Input {...bind('workPhone')} type="tel" className={FIELD} placeholder="+1 (555) 000-0000" />
                    </Field>
                    <Field label="Street address" htmlFor="street" className="sm:col-span-6">
                      <Input {...bind('street')} className={FIELD} />
                    </Field>
                    <Field label="Suburb" htmlFor="suburb" className="sm:col-span-2">
                      <Input {...bind('suburb')} className={FIELD} />
                    </Field>
                    <Field label="City" htmlFor="city" className="sm:col-span-2">
                      <Input {...bind('city')} className={FIELD} />
                    </Field>
                    <Field label="Postal code" htmlFor="postalCode" className="sm:col-span-2">
                      <Input {...bind('postalCode')} className={FIELD} />
                    </Field>
                  </Section>

                  <Section id="emergency" title="Emergency and health" description="Who to call, and anything staff should know.">
                    <Field label="Contact name" htmlFor="emergencyContactName">
                      <Input {...bind('emergencyContactName')} className={FIELD} />
                    </Field>
                    <Field label="Relationship" htmlFor="emergencyContactRelationship">
                      <Input {...bind('emergencyContactRelationship')} className={FIELD} placeholder="Spouse, parent, friend" />
                    </Field>
                    <Field label="Phone" htmlFor="emergencyContactPhone">
                      <Input {...bind('emergencyContactPhone')} type="tel" className={FIELD} />
                    </Field>
                    <Field label="Email" htmlFor="emergencyContactEmail">
                      <Input {...bind('emergencyContactEmail')} type="email" className={FIELD} />
                    </Field>
                    <Field label="Medical conditions" htmlFor="medicalConditions" className="sm:col-span-6">
                      <Textarea {...bind('medicalConditions')} rows={3} className={FIELD} placeholder="Conditions or allergies" />
                    </Field>
                  </Section>

                  <Section id="background" title="Background" description="Work and how they found the gym.">
                    <Field label="Occupation" htmlFor="occupation">
                      <Input {...bind('occupation')} className={FIELD} />
                    </Field>
                    <Field label="Organization" htmlFor="organization">
                      <Input {...bind('organization')} className={FIELD} />
                    </Field>
                    <Field label="Source promotion" htmlFor="sourcePromotion">
                      <Select value={formData.sourcePromotionId} onValueChange={(value) => setField('sourcePromotionId', value)}>
                        <SelectTrigger id="sourcePromotion" className={FIELD}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                          {sourcePromotions.filter(p => p.isActive).map((promo) => (
                            <SelectItem key={promo.id} value={promo.id}>{promo.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                  </Section>

                  <Section id="membership" title="Membership" description="The plan and portal access.">
                    <Field label="Membership plan" htmlFor="membershipId" required className="sm:col-span-6">
                      <Select value={formData.membershipId} onValueChange={(value) => setField('membershipId', value)}>
                        <SelectTrigger id="membershipId" className={FIELD}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                          {memberships.map((membership) => (
                            <SelectItem key={membership.id} value={membership.id}>
                              {membership.membershipType.replace(/_/g, ' ')} - ${membership.price} ({membership.durationDays} days)
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Joining date" htmlFor="joiningDate" required>
                      <Popover>
                        <PopoverTrigger>
                          <Button
                            id="joiningDate"
                            variant="outline"
                            className={cn(
                              "w-full justify-start text-left font-normal",
                              !formData.joiningDate && "text-muted-foreground"
                            )}
                          >
                            <CalendarIcon className="mr-2 h-4 w-4" />
                            {formData.joiningDate ? format(formData.joiningDate, "PPP") : <span>Pick a date</span>}
                          </Button>
                        </PopoverTrigger>
                        <PopoverContent className="w-auto p-0 bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                          <Calendar
                            mode="single"
                            selected={formData.joiningDate}
                            onSelect={(date) => date && setField('joiningDate', date)}
                          />
                        </PopoverContent>
                      </Popover>
                    </Field>
                    <Field label="Portal access" htmlFor="hasPortalAccess" className="sm:col-span-6">
                      <div className="flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => setField('hasPortalAccess', !formData.hasPortalAccess)}
                          className={cn(
                            "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                            formData.hasPortalAccess ? "bg-[#668e2b]" : "bg-neutral-200 dark:bg-neutral-700"
                          )}
                        >
                          <span
                            className={cn(
                              "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                              formData.hasPortalAccess ? "translate-x-6" : "translate-x-1"
                            )}
                          />
                        </button>
                        <span className={cn("text-sm", MUTED)}>
                          {formData.hasPortalAccess ? (
                            <span className="flex items-center gap-1">
                              <Shield className="h-4 w-4" />
                              Member will receive portal access
                            </span>
                          ) : (
                            "No portal access (can be added later)"
                          )}
                        </span>
                      </div>
                    </Field>
                    <Field label="Trainer name" htmlFor="trainerName">
                      <Input {...bind('trainerName')} className={FIELD} />
                    </Field>
                    <Field label="Involvement type" htmlFor="involvementTypeId">
                      <Select value={formData.involvementTypeId} onValueChange={(value) => setField('involvementTypeId', value)}>
                        <SelectTrigger id="involvementTypeId" className={FIELD}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent className="bg-white dark:bg-[#0a0a0a] border-neutral-200 dark:border-white/10">
                          {involvementTypes.filter(t => t.isActive).map((type) => (
                            <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </Field>
                    <Field label="Key fob or token" htmlFor="keyFoBOrToken">
                      <Input {...bind('keyFoBOrToken')} className={FIELD} />
                    </Field>
                    <Field label="Notes" htmlFor="notes" className="sm:col-span-6">
                      <Textarea {...bind('notes')} rows={3} className={FIELD} placeholder="Any additional notes..." />
                    </Field>
                  </Section>

                  {error && (
                    <div className="mt-6 rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-800 dark:border-red-800/40 dark:bg-red-950/20 dark:text-red-400">
                      {error}
                    </div>
                  )}

                  <div className="mt-8 flex items-center justify-end gap-3">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => router.back()}
                      disabled={isSaving}
                    >
                      Cancel
                    </Button>
                    <Button
                      type="submit"
                      disabled={isSaving || requiredDone < requiredTotal}
                      className="bg-[#668e2b] hover:bg-[#7a9f3a] text-black"
                    >
                      {isSaving ? 'Creating...' : 'Create member'}
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>
      </div>
    </SidebarProvider>
  )
}
