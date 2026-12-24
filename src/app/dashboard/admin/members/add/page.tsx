"use client"

import { useState, useEffect, useRef } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { format, parse } from 'date-fns'
import { ArrowLeft, Calendar as CalendarIcon, Camera, Check, Plus, X, Shield } from 'lucide-react'
import { AppSidebar } from '@/components/app-sidebar'
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar'
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb'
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

const CONTROL = 'h-10 w-full shadow-none'

function Section({ id, title, description, children }: {
  id: string
  title: string
  description: string
  children: React.ReactNode
}) {
  return (
    <section id={id} className="scroll-mt-6 border-b py-10 first:pt-0 last:border-b-0">
      <div className="mb-6">
        <h2 className="text-base font-semibold tracking-tight">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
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
      <Label htmlFor={htmlFor} className="text-[13px] font-medium">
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
    } else if (status === "authenticated" && session?.user?.role !== 'ADMIN') {
      router.push("/dashboard/front-desk-role")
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
        router.push('/dashboard/admin/members')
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
        <AppSidebar />
        <SidebarInset>
          <div className="flex h-screen items-center justify-center">
            <div className="h-6 w-6 animate-spin rounded-full border-2 border-foreground border-t-transparent" />
          </div>
        </SidebarInset>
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
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" />
          <Separator orientation="vertical" className="mr-2 h-4" />
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem className="hidden sm:block">
                <BreadcrumbLink href="/dashboard/admin">Dashboard</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator className="hidden sm:block" />
              <BreadcrumbItem>
                <BreadcrumbLink href="/dashboard/admin/members">Members</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbPage>New</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </header>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col">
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
            <h1 className="text-3xl font-semibold tracking-tight">New member</h1>
            <p className="mt-2 text-sm text-muted-foreground">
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
                    className="group relative flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  >
                    {portraitPhoto ? (
                      <img src={portraitPhoto} alt="" className="h-full w-full object-cover" />
                    ) : initials ? (
                      <span className="text-xl font-medium text-muted-foreground">{initials}</span>
                    ) : (
                      <Camera className="h-6 w-6 text-muted-foreground" />
                    )}
                    <span className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition-opacity group-hover:opacity-100">
                      <Camera className="h-5 w-5" />
                    </span>
                  </button>
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium">{fullName || 'Unnamed member'}</p>
                    {portraitPhoto ? (
                      <button type="button" onClick={() => setPortraitPhoto(null)} className="mt-1 text-xs text-destructive hover:underline">
                        Remove photo
                      </button>
                    ) : (
                      <p className="mt-1 text-xs text-muted-foreground">Photo up to 5MB</p>
                    )}
                  </div>
                </div>

                <nav aria-label="Form sections" className="mt-8 hidden border-t pt-4 lg:block">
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
                    <Input {...bind('firstName')} className={CONTROL} required />
                  </Field>
                  <Field label="Last name" htmlFor="lastName" required>
                    <Input {...bind('lastName')} className={CONTROL} required />
                  </Field>
                  <Field label="Date of birth" htmlFor="dateOfBirth">
                    <Input
                      id="dateOfBirth"
                      type="date"
                      className={CONTROL}
                      max={format(new Date(), 'yyyy-MM-dd')}
                      value={formData.dateOfBirth ? format(formData.dateOfBirth, 'yyyy-MM-dd') : ''}
                      onChange={(e) =>
                        setField('dateOfBirth', e.target.value ? parse(e.target.value, 'yyyy-MM-dd', new Date()) : null)
                      }
                    />
                  </Field>
                  <Field label="Gender" htmlFor="gender">
                    <Select value={formData.gender} onValueChange={(value) => setField('gender', value)}>
                      <SelectTrigger id="gender" className={CONTROL}>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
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
                    <Input {...bind('email')} type="email" className={CONTROL} placeholder="name@example.com" required />
                    {emailError && <p className="mt-1 text-sm text-destructive">{emailError}</p>}
                    {emailInfo && <p className="mt-1 text-sm text-muted-foreground">{emailInfo}</p>}
                  </Field>
                  <Field label="Cell phone" htmlFor="cellPhone">
                    <Input {...bind('cellPhone')} type="tel" className={CONTROL} placeholder="+1 (555) 000-0000" />
                  </Field>
                  <Field label="Work phone" htmlFor="workPhone">
                    <Input {...bind('workPhone')} type="tel" className={CONTROL} placeholder="+1 (555) 000-0000" />
                  </Field>
                  <Field label="Street address" htmlFor="street" className="sm:col-span-6">
                    <Input {...bind('street')} className={CONTROL} />
                  </Field>
                  <Field label="Suburb" htmlFor="suburb" className="sm:col-span-2">
                    <Input {...bind('suburb')} className={CONTROL} />
                  </Field>
                  <Field label="City" htmlFor="city" className="sm:col-span-2">
                    <Input {...bind('city')} className={CONTROL} />
                  </Field>
                  <Field label="Postal code" htmlFor="postalCode" className="sm:col-span-2">
                    <Input {...bind('postalCode')} className={CONTROL} />
                  </Field>
                </Section>

                <Section id="emergency" title="Emergency and health" description="Who to call, and anything staff should know.">
                  <Field label="Contact name" htmlFor="emergencyContactName">
                    <Input {...bind('emergencyContactName')} className={CONTROL} />
                  </Field>
                  <Field label="Relationship" htmlFor="emergencyContactRelationship">
                    <Input {...bind('emergencyContactRelationship')} className={CONTROL} placeholder="Spouse, parent, friend" />
                  </Field>
                  <Field label="Phone" htmlFor="emergencyContactPhone">
                    <Input {...bind('emergencyContactPhone')} type="tel" className={CONTROL} />
                  </Field>
                  <Field label="Email" htmlFor="emergencyContactEmail">
                    <Input {...bind('emergencyContactEmail')} type="email" className={CONTROL} />
                  </Field>
                  <Field label="Medical conditions" htmlFor="medicalConditions" className="sm:col-span-6">
                    <Textarea {...bind('medicalConditions')} rows={3} className="shadow-none" placeholder="Conditions or allergies" />
                  </Field>
                </Section>

                <Section id="background" title="Background" description="Work and how they found the gym.">
                  <Field label="Occupation" htmlFor="occupation">
                    <Input {...bind('occupation')} className={CONTROL} />
                  </Field>
                  <Field label="Organization" htmlFor="organization">
                    <Input {...bind('organization')} className={CONTROL} />
                  </Field>
                  <Field label="Source promotion" htmlFor="sourcePromotion">
                    <Select value={formData.sourcePromotionId} onValueChange={(value) => setField('sourcePromotionId', value)}>
                      <SelectTrigger id="sourcePromotion" className={CONTROL}>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {sourcePromotions.filter(p => p.isActive).map((promo) => (
                          <SelectItem key={promo.id} value={promo.id}>{promo.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                </Section>

                <Section id="membership" title="Membership" description="Choose a plan and set up their access.">
                  <fieldset className="sm:col-span-6">
                    <legend className="mb-3 text-[13px] font-medium">
                      Plan<span className="text-destructive">*</span>
                    </legend>
                    {memberships.length === 0 ? (
                      <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">
                        No membership plans to show.
                      </p>
                    ) : (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {memberships.map((membership) => {
                          const selected = formData.membershipId === membership.id
                          return (
                            <label
                              key={membership.id}
                              className={cn(
                                'relative cursor-pointer rounded-lg border p-4 transition-colors focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2',
                                selected ? 'border-foreground ring-1 ring-foreground' : 'hover:border-foreground/30'
                              )}
                            >
                              <input
                                type="radio"
                                name="membershipId"
                                value={membership.id}
                                checked={selected}
                                onChange={() => setField('membershipId', membership.id)}
                                className="sr-only"
                                required
                              />
                              <span className="flex items-center justify-between gap-2">
                                <span className="text-sm font-medium capitalize">
                                  {membership.membershipType.replace(/_/g, ' ').toLowerCase()}
                                </span>
                                {selected ? (
                                  <Check className="h-4 w-4 shrink-0" />
                                ) : membership.isVIP ? (
                                  <span className="rounded-full border px-2 text-[11px] text-muted-foreground">VIP</span>
                                ) : null}
                              </span>
                              {membership.membershipSubtype && (
                                <span className="mt-0.5 block text-xs capitalize text-muted-foreground">
                                  {membership.membershipSubtype.replace(/_/g, ' ').toLowerCase()}
                                  {membership.isVIP && selected && ' · VIP'}
                                </span>
                              )}
                              <span className="mt-4 block text-2xl font-semibold tracking-tight">
                                ${membership.price}
                                <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                                  / {membership.durationDays} days
                                </span>
                              </span>
                            </label>
                          )
                        })}
                      </div>
                    )}
                  </fieldset>

                  <Field label="Joining date" htmlFor="joiningDate" required>
                    <Popover>
                      <PopoverTrigger asChild>
                        <Button id="joiningDate" type="button" variant="outline" className={cn(CONTROL, 'justify-start font-normal')}>
                          <CalendarIcon className="mr-2 h-4 w-4 text-muted-foreground" />
                          {format(formData.joiningDate, 'PPP')}
                        </Button>
                      </PopoverTrigger>
                      <PopoverContent className="w-auto p-0" align="start">
                        <Calendar
                          mode="single"
                          selected={formData.joiningDate}
                          onSelect={(date) => setField('joiningDate', date || new Date())}
                          initialFocus
                        />
                      </PopoverContent>
                    </Popover>
                  </Field>
                  <Field label="Involvement type" htmlFor="involvementType">
                    <Select value={formData.involvementTypeId} onValueChange={(value) => setField('involvementTypeId', value)}>
                      <SelectTrigger id="involvementType" className={CONTROL}>
                        <SelectValue placeholder="Select" />
                      </SelectTrigger>
                      <SelectContent>
                        {involvementTypes.filter(t => t.isActive).map((type) => (
                          <SelectItem key={type.id} value={type.id}>{type.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </Field>
                  <Field label="Trainer" htmlFor="trainerName">
                    <Input {...bind('trainerName')} className={CONTROL} />
                  </Field>
                  <Field label="Club" htmlFor="club">
                    <Input {...bind('club')} className={CONTROL} />
                  </Field>
                  <Field label="Key fob or token" htmlFor="keyFoBOrToken" className="sm:col-span-6">
                    <Input {...bind('keyFoBOrToken')} className={CONTROL} />
                  </Field>
                  <Field label="Portal Access" htmlFor="hasPortalAccess" className="sm:col-span-6">
                    <div className="flex items-center gap-3">
                      <input
                        type="checkbox"
                        id="hasPortalAccess"
                        checked={formData.hasPortalAccess}
                        onChange={(e) => setField('hasPortalAccess', e.target.checked)}
                        className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                      />
                      <label htmlFor="hasPortalAccess" className="text-sm">
                        <span className="font-medium">Enable member portal access</span>
                        <p className="text-muted-foreground">
                          Members with portal access can log in to view their check-ins, smoothie orders, and membership status.
                        </p>
                      </label>
                    </div>
                  </Field>
                  <Field label="Tags" htmlFor="newTag" className="sm:col-span-6">
                    <div className="flex gap-2">
                      <Input
                        id="newTag"
                        value={newTag}
                        onChange={(e) => setNewTag(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddTag())}
                        placeholder="Type a tag and press Enter"
                        className={CONTROL}
                      />
                      <Button type="button" variant="outline" size="icon" className="h-10 w-10 shrink-0 shadow-none" onClick={handleAddTag} aria-label="Add tag">
                        <Plus className="h-4 w-4" />
                      </Button>
                    </div>
                    {tags.length > 0 && (
                      <ul className="flex flex-wrap gap-2 pt-1">
                        {tags.map((tag) => (
                          <li key={tag} className="flex items-center gap-1.5 rounded-full bg-muted py-1 pl-3 pr-2 text-xs">
                            {tag}
                            <button type="button" onClick={() => setTags(tags.filter(t => t !== tag))} aria-label={`Remove ${tag}`}>
                              <X className="h-3 w-3 text-muted-foreground hover:text-foreground" />
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </Field>
                  <Field label="Notes" htmlFor="notes" className="sm:col-span-6">
                    <Textarea {...bind('notes')} rows={3} className="shadow-none" />
                  </Field>
                </Section>
              </div>
            </div>
          </div>

          {/* Sticky action bar */}
          <div className="sticky bottom-0 z-10 border-t bg-background/85 backdrop-blur">
            <div className="mx-auto flex w-full max-w-5xl items-center justify-between gap-3 px-5 py-3 sm:px-8">
              <div className="flex flex-col gap-1">
                <p className="text-xs text-muted-foreground" aria-live="polite">
                  {requiredDone} of {requiredTotal} required sections complete
                </p>
                {error && (
                  <p className="text-xs text-destructive">{error}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-2">
                <Button type="button" variant="ghost" onClick={() => router.back()}>
                  Cancel
                </Button>
                <Button type="submit" disabled={isSaving}>
                  {isSaving ? 'Creating…' : 'Create member'}
                </Button>
              </div>
            </div>
          </div>
        </form>
      </SidebarInset>
    </SidebarProvider>
  )
}