'use client'

import { Input } from '@/components/ui/input'
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemMedia
} from "@/components/ui/item"
import { AlertCircleIcon, EyeIcon, EyeOffIcon, CircleCheckIcon } from '@hugeicons/core-free-icons'
import { HugeiconsIcon } from '@hugeicons/react'
import { useTheme } from 'next-themes'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, useEffect, useState } from 'react'
import { Suspense } from 'react'

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" className="size-5 shrink-0" xmlns="http://www.w3.org/2000/svg">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}

function LeftPanel() {
  const { theme, systemTheme } = useTheme()
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  const currentTheme = theme === 'system' ? systemTheme : theme
  const logoSrc = !mounted ? '/hlogo-dark.svg' : (currentTheme === 'dark' ? '/hlogo-dark.svg' : '/hlogo-light.svg')

  return (
    <div className="relative hidden lg:flex flex-col items-center text-center justify-between w-1/2 min-h-screen dark:bg-black overflow-hidden px-14 py-12 select-none" style={{ backgroundColor: '#F2F1EC' }}>
      {/* Logo */}
      <Link href="/" className="">
        <Image
          src={logoSrc}
          alt="Burn Box Logo"
          width={200}
          height={200}
          className="object-contain"
        />
      </Link>

      {/* Central copy */}
      <div className="relative z-10">
        <p className="text-[10px] uppercase tracking-[0.2em] dark:text-white/40 font-medium mb-6" style={{ color: 'rgba(0, 0, 0, 0.4)' }}>
          Operations Hub
        </p>

        <h2
          className="text-[2.5rem] font-semibold leading-[1.12] tracking-[-0.035em] dark:text-white"
          style={{ fontFamily: 'var(--font-serif, Georgia, serif)', color: 'black' }}
        >
          Welcome to the <em className="dark:text-[#7aaa40] italic font-normal" style={{ color: '#668E2B' }}>team</em>
        </h2>

        <p className="mt-6 dark:text-white/60 text-sm leading-[1.75] max-w-88" style={{ color: 'rgba(0, 0, 0, 0.6)' }}>
          Set up your account to start managing inventory, recipes, and sales across Burn Box operations.
        </p>
      </div>

      {/* Bottom */}
      <div className="relative z-10">
        <p className="text-[11px] dark:text-[#283d22] tracking-wide" style={{ color: '#4a5e42' }}>
          v1.0 — Built for Burn Box
        </p>
      </div>
    </div>
  )
}

function EmployeeSetupContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const token = searchParams.get('token')

  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [loading, setLoading] = useState(true)
  const [inviteValid, setInviteValid] = useState(false)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteName, setInviteName] = useState('')
  const [invitedBy, setInvitedBy] = useState('')
  const [success, setSuccess] = useState(false)

  useEffect(() => {
    if (!token) {
      setError('Invalid invite link')
      setLoading(false)
      return
    }

    // Validate the invite token
    fetch(`/api/employee-invites/accept?token=${token}`)
      .then(res => res.json())
      .then(data => {
        if (data.valid) {
          setInviteValid(true)
          setInviteEmail(data.email)
          setInviteName(data.name || '')
          setInvitedBy(data.invitedBy?.name || 'Admin')
        } else {
          setError(data.error || 'Invalid invite link')
        }
      })
      .catch(err => {
        console.error('Error validating invite:', err)
        setError('Failed to validate invite')
      })
      .finally(() => {
        setLoading(false)
      })
  }, [token])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setEmailError('')
    setPasswordError('')
    setSubmitted(true)

    const formData = new FormData(event.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string
    const name = formData.get('name') as string

    // Client-side validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!email || !emailRegex.test(email)) {
      setEmailError('Please enter a valid email address')
      setSubmitted(false)
      return
    }

    if (email.toLowerCase() !== inviteEmail.toLowerCase()) {
      setEmailError('Email does not match the invite')
      setSubmitted(false)
      return
    }

    if (!password || password.length < 6) {
      setPasswordError('Password must be at least 6 characters')
      setSubmitted(false)
      return
    }

    try {
      const response = await fetch('/api/employee-invites/accept', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token, email, password, name })
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess(true)
        setTimeout(() => {
          router.push('/auth/login')
        }, 2000)
      } else {
        setError(data.error || 'Failed to create account')
        setSubmitted(false)
      }
    } catch (error) {
      console.error('Setup error:', error)
      setError('An error occurred. Please try again.')
      setSubmitted(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center" style={{ fontFamily: 'var(--font-inter)', backgroundColor: 'black' }}>
        <div className="text-center">
          <svg className="animate-spin size-8 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          <p className="text-white/60">Validating invite...</p>
        </div>
      </div>
    )
  }

  if (error && !inviteValid) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ fontFamily: 'var(--font-inter)', backgroundColor: 'black' }}>
        <div className="w-full max-w-sm">
          <div className="w-full rounded-2xl border p-6 sm:p-8 text-center" style={{ borderColor: '#3a3a3a', backgroundColor: 'rgba(26, 26, 26, 0.8)' }}>
            <HugeiconsIcon icon={AlertCircleIcon} className="size-12 mx-auto mb-4" style={{ color: '#dc2626' }} />
            <h2 className="text-xl font-bold text-white mb-2">Invalid Invite</h2>
            <p className="text-white/60 mb-6">{error}</p>
            <Link href="/auth/login">
              <button className="h-11 w-full rounded-xl text-sm font-semibold transition" style={{ backgroundColor: '#9DBD61', color: '#0a0f07' }}>
                Go to Login
              </button>
            </Link>
          </div>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center px-4" style={{ fontFamily: 'var(--font-inter)', backgroundColor: 'black' }}>
        <div className="w-full max-w-sm">
          <div className="w-full rounded-2xl border p-6 sm:p-8 text-center" style={{ borderColor: '#3a3a3a', backgroundColor: 'rgba(26, 26, 26, 0.8)' }}>
            <HugeiconsIcon icon={CircleCheckIcon} className="size-12 mx-auto mb-4" style={{ color: '#9DBD61' }} />
            <h2 className="text-xl font-bold text-white mb-2">Account Created!</h2>
            <p className="text-white/60 mb-6">Redirecting to login...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="flex min-h-screen" style={{ fontFamily: 'var(--font-inter)' }}>

      {/* LEFT */}
      <LeftPanel />

      {/* RIGHT */}
      <div className="relative flex flex-col items-center justify-center w-full lg:w-1/2 min-h-screen dark:bg-[#F7F8F2] px-4 sm:px-6 py-10 sm:py-14 overflow-hidden" style={{ backgroundColor: 'black' }}>

        {/* Soft radial glow */}
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 z-0">
          <div style={{
            position: 'absolute', left: '50%', top: '45%',
            width: '70%', height: '60%',
            background: 'radial-gradient(ellipse at center, #C5D99A 0%, #9DBD61 28%, transparent 70%)',
            filter: 'blur(130px)', opacity: 0.22,
            transform: 'translate(-50%, -50%)',
          }} className="dark:opacity-15" />
          <div style={{
            position: 'absolute', left: '62%', top: '62%',
            width: '50%', height: '45%',
            background: 'radial-gradient(ellipse at center, #9BC8C6 0%, #6FA9A5 32%, transparent 70%)',
            filter: 'blur(110px)', opacity: 0.18,
            transform: 'translate(-50%, -50%)',
          }} className="dark:opacity-10" />
        </div>

        <div className="relative z-10 w-full max-w-sm">

          {/* Heading */}
          <h1
            className="text-[1.5rem] sm:text-[1.75rem] font-bold text-center dark:text-[#182015] leading-tight mb-2"
            style={{ fontFamily: 'var(--font-serif, Georgia, serif)', color: 'white' }}
          >
            Set up your <em className="dark:text-[#668E2B]" style={{ color: '#9DBD61' }}>account</em>
          </h1>

          <p className="text-sm text-center dark:text-[#5F675C] mb-6 sm:mb-8" style={{ color: '#A9AAA0' }}>
            You've been invited by <span className="font-medium" style={{ color: '#9DBD61' }}>{invitedBy}</span>
          </p>

          {/* Spam folder reminder */}
          <div className="mb-6 p-3 rounded-lg text-xs text-center" style={{ backgroundColor: 'rgba(251, 191, 36, 0.1)', border: '1px solid rgba(251, 191, 36, 0.3)' }}>
            <span style={{ color: '#fcd34d' }}>⚠️ If you didn't receive the invite email, please check your spam folder.</span>
          </div>

          {/* Card */}
          <div className="w-full rounded-2xl border backdrop-blur-sm p-6 sm:p-8 shadow-xl dark:border-[#D8DDD1] dark:bg-white/80" style={{ borderColor: '#3a3a3a', backgroundColor: 'rgba(26, 26, 26, 0.8)', boxShadow: '0 20px 25px -5px rgba(49, 65, 43, 0.1)' }}>
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              {error && (
                <Item variant="outline" className="border-rose-500/50 dark:bg-rose-50" style={{ backgroundColor: 'rgba(49, 7, 22, 0.2)' }}>
                  <ItemMedia variant="icon">
                    <HugeiconsIcon icon={AlertCircleIcon} className="size-5" style={{ color: '#dc2626' }} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemDescription className="dark:text-rose-400" style={{ color: '#dc2626' }}>
                      {error}
                    </ItemDescription>
                  </ItemContent>
                </Item>
              )}

              {/* Name */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="name" className="text-sm font-medium dark:text-[#182015]" style={{ color: 'white' }}>
                  Full Name
                </label>
                <Input
                  id="name"
                  name="name"
                  type="text"
                  placeholder="John Doe"
                  defaultValue={inviteName}
                  className="rounded-md bg-transparent dark:text-black dark:border-neutral-300"
                  style={{ color: 'white', borderColor: '#262626' }}
                />
              </div>

              {/* Email */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="email" className="text-sm font-medium dark:text-[#182015]" style={{ color: 'white' }}>
                  Email
                </label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  required
                  defaultValue={inviteEmail}
                  placeholder="your@email.com"
                  className={`rounded-md bg-transparent dark:text-black dark:border-neutral-300 ${emailError
                      ? 'dark:bg-[#feedf4] dark:border-[#fabed0] focus:ring-rose-500/20'
                      : ''
                    }`}
                  style={{ color: 'white', borderColor: '#262626' }}
                />
                {emailError && (
                  <p className="text-xs dark:text-rose-400 mt-1" style={{ color: '#dc2626' }}>{emailError}</p>
                )}
              </div>

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <label htmlFor="password" className="text-sm font-medium dark:text-[#182015]" style={{ color: 'white' }}>
                  Password
                </label>
                <div className="relative">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    placeholder="••••••••••••"
                    className={`rounded-md bg-transparent pr-10 dark:text-black border dark:border-neutral-300 ${passwordError
                        ? 'dark:bg-[#feedf4] dark:border-[#fabed0] focus:ring-rose-500/20'
                        : ''
                      }`}
                    style={{ color: 'white', borderColor: '#262626' }}
                  />
                  <button
                    type="button"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    onClick={() => setShowPassword(v => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 dark:text-[#7A8275] dark:hover:text-[#293126] transition"
                    style={{ color: '#555' }}
                    onMouseEnter={(e) => e.currentTarget.style.color = '#F3F4D4'}
                    onMouseLeave={(e) => e.currentTarget.style.color = '#555'}
                  >
                    {showPassword
                      ? <HugeiconsIcon icon={EyeOffIcon} className="size-5" />
                      : <HugeiconsIcon icon={EyeIcon} className="size-5" />}
                  </button>
                </div>
                {passwordError && (
                  <p className="text-xs dark:text-rose-400 mt-1" style={{ color: '#dc2626' }}>{passwordError}</p>
                )}
              </div>

              {/* Submit */}
              <button
                type="submit"
                disabled={submitted}
                className="mt-1 h-11 w-full rounded-xl text-sm font-semibold transition disabled:opacity-80 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 dark:bg-[#182015] dark:text-white dark:hover:bg-[#293126] flex items-center justify-center gap-2"
                style={{ backgroundColor: '#9DBD61', color: '#0a0f07' }}
                onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#b5d475'}
                onMouseLeave={(e) => e.currentTarget.style.backgroundColor = '#9DBD61'}
              >
                {submitted ? (
                  <>
                    <svg className="animate-spin size-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" aria-hidden="true">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
                    </svg>
                    Creating account...
                  </>
                ) : 'Create Account'}
              </button>
            </form>
          </div>

          {/* Back to login */}
          <p className="mt-6 text-sm dark:text-[#5F675C] text-center" style={{ color: '#888' }}>
            Already have an account?{' '}
            <Link
              href="/auth/login"
              className="dark:text-[#526F1F] dark:hover:text-[#668E2B] font-medium transition"
              style={{ color: '#9DBD61' }}
            >
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  )
}

export default function Page() {
  return (
    <Suspense fallback={
      <div className="flex min-h-screen items-center justify-center" style={{ fontFamily: 'var(--font-inter)', backgroundColor: 'black' }}>
        <div className="text-center">
          <svg className="animate-spin size-8 mx-auto mb-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
          </svg>
          <p className="text-white/60">Loading...</p>
        </div>
      </div>
    }>
      <EmployeeSetupContent />
    </Suspense>
  )
}
