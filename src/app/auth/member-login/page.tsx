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
import { signIn } from 'next-auth/react'
import { useTheme } from 'next-themes'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'
import { FormEvent, useEffect, useRef, useState, Suspense } from 'react'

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

function MemberLoginForm() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const callbackUrl = searchParams.get('callbackUrl') || '/member-portal'

  const { theme, systemTheme } = useTheme()
  const [mounted, setMounted] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [submitted, setSubmitted] = useState(false)
  const [error, setError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [passwordError, setPasswordError] = useState('')
  const [googleError, setGoogleError] = useState('')
  const [successMessage, setSuccessMessage] = useState('')
  const passwordRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    setMounted(true)
    if (searchParams.get('setup') === 'success') {
      setSuccessMessage('Account setup complete! Please sign in to continue.')
    }
  }, [searchParams])

  const currentTheme = theme === 'system' ? systemTheme : theme
  const logoSrc = !mounted ? '/hlogo-dark.svg' : (currentTheme === 'dark' ? '/hlogo-dark.svg' : '/hlogo-light.svg')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setEmailError('')
    setPasswordError('')
    setSubmitted(true)

    const formData = new FormData(event.currentTarget)
    const email = formData.get('email') as string
    const password = formData.get('password') as string

    // Client-side validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

    if (!email || !emailRegex.test(email)) {
      setEmailError('Please enter a valid email address')
      setSubmitted(false)
      return
    }

    if (!password) {
      if (email && passwordRef.current) {
        passwordRef.current.focus()
        setSubmitted(false)
        return
      }
      setPasswordError('Please enter your password')
      setSubmitted(false)
      return
    }

    try {
      const result = await signIn('credentials', {
        email,
        password,
        callbackUrl
      })

      if (result?.error) {
        setError('Incorrect email or password')
        setSubmitted(false)
      }
    } catch (error) {
      console.error('Login error:', error)
      setError('An error occurred. Please try again.')
      setSubmitted(false)
    }
  }

  const handleGoogleSignIn = async () => {
    setGoogleError('')
    const result = await signIn('google', { callbackUrl, redirect: false })
    if (result?.error) {
      setGoogleError('No account found with this email. Please contact support.')
    } else if (result?.ok) {
      router.push(callbackUrl)
    }
  }

  return (
    <div className="min-h-screen flex flex-col" style={{ fontFamily: 'var(--font-inter)' }}>
      {/* Header with Logo */}
      <div className="w-full px-6 py-4 flex items-center justify-center">
        <Link href="/" className="shrink-0">
          <Image
            src={logoSrc}
            alt="Burn Box Logo"
            width={120}
            height={120}
            className="object-contain"
          />
        </Link>
      </div>

      {/* Main Content */}
      <div className="flex-1 flex items-center justify-center px-4 pb-8">
        <div className="w-full max-w-md">
          {/* Heading */}
          <div className="text-center mb-6">
            <h1
              className="text-2xl sm:text-3xl font-bold mb-2"
              style={{ fontFamily: 'var(--font-serif, Georgia, serif)', color: 'white' }}
            >
              Member <em className="italic font-normal" style={{ color: '#9DBD61' }}>Portal</em>
            </h1>
            <p className="text-sm dark:text-[#5F675C]" style={{ color: '#A9AAA0' }}>
              Sign in to access your account
            </p>
          </div>

          {/* Card */}
          <div className="w-full rounded-2xl border backdrop-blur-sm p-6 shadow-xl dark:border-[#D8DDD1] dark:bg-white/80" style={{ borderColor: '#3a3a3a', backgroundColor: 'rgba(26, 26, 26, 0.8)' }}>
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              {successMessage && (
                <Item variant="outline" className="border-green-500/50 dark:bg-green-50" style={{ backgroundColor: 'rgba(22, 101, 52, 0.2)' }}>
                  <ItemMedia variant="icon">
                    <HugeiconsIcon icon={CircleCheckIcon} className="size-5" style={{ color: '#22c55e' }} />
                  </ItemMedia>
                  <ItemContent>
                    <ItemDescription className="dark:text-green-400" style={{ color: '#22c55e' }}>
                      {successMessage}
                    </ItemDescription>
                  </ItemContent>
                </Item>
              )}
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
                <div className="flex items-center justify-between">
                  <label htmlFor="password" className="text-sm font-medium dark:text-[#182015]" style={{ color: 'white' }}>
                    Password
                  </label>
                  <Link href="/auth/passwordreset">
                    <button
                      type="button"
                      className="text-sm dark:text-[#526F1F] dark:hover:text-[#668E2B] transition"
                      style={{ color: '#A2A03E' }}
                      onMouseEnter={(e) => e.currentTarget.style.color = '#C5CB68'}
                      onMouseLeave={(e) => e.currentTarget.style.color = '#A2A03E'}
                    >
                      Forgot?
                    </button>
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    ref={passwordRef}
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
                className="mt-2 h-12 w-full rounded-xl text-sm font-semibold transition disabled:opacity-80 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 dark:bg-[#182015] dark:text-white dark:hover:bg-[#293126] flex items-center justify-center gap-2"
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
                    Signing in...
                  </>
                ) : 'Sign In'}
              </button>
            </form>

            {/* Google */}
            <button
              type="button"
              onClick={handleGoogleSignIn}
              aria-label="Continue with Google"
              className="mt-4 flex h-12 w-full items-center justify-center gap-3 rounded-xl border px-4 transition dark:border-[#D8DDD1] dark:bg-[#F7F8F2] dark:hover:border-[#668E2B]/50 dark:hover:bg-[#EEF2E8] focus-visible:outline-none focus-visible:ring-2"
              style={{ borderColor: '#3a3a3a', backgroundColor: '#1a1a1a' }}
              onMouseEnter={(e) => {
                e.currentTarget.style.borderColor = 'rgba(102, 142, 43, 0.3)'
                e.currentTarget.style.backgroundColor = '#2a2a2a'
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.borderColor = '#3a3a3a'
                e.currentTarget.style.backgroundColor = '#1a1a1a'
              }}
            >
              <GoogleIcon />
              <span className="text-sm font-semibold dark:text-[#182015]" style={{ color: 'white' }}>Continue with Google</span>
            </button>
            {googleError && (
              <p className="text-xs dark:text-rose-400 mt-2 text-center" style={{ color: '#dc2626' }}>{googleError}</p>
            )}
          </div>

          {/* Need help */}
          <div className="mt-6 text-center space-y-2">
            <p className="text-sm dark:text-[#5F675C]" style={{ color: '#888' }}>
              Need help?{' '}
              <a
                href="#"
                className="dark:text-[#526F1F] dark:hover:text-[#668E2B] font-medium transition"
                style={{ color: '#9DBD61' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#b5d475'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#9DBD61'}
              >
                Contact Support
              </a>
            </p>
            <p className="text-xs dark:text-[#5F675C]" style={{ color: '#666' }}>
              Staff member?{' '}
              <Link
                href="/auth/login"
                className="dark:text-[#526F1F] dark:hover:text-[#668E2B] font-medium transition"
                style={{ color: '#9DBD61' }}
                onMouseEnter={(e) => e.currentTarget.style.color = '#b5d475'}
                onMouseLeave={(e) => e.currentTarget.style.color = '#9DBD61'}
              >
                Sign in as Staff
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}

export default function MemberLoginPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <MemberLoginForm />
    </Suspense>
  )
}
