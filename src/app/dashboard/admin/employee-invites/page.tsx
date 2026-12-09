'use client'

import { useState, useEffect } from 'react'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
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
import { Button } from "@/components/ui/button"
import { Card } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Mail, Send, Copy, CheckCircle, AlertCircle } from "lucide-react"

export default function EmployeeInvitesPage() {
  const { data: session, status } = useSession()
  const router = useRouter()

  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [inviteLink, setInviteLink] = useState('')
  const [copied, setCopied] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login")
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/dashboard/front-desk-role")
    }
  }, [status, session, router])

  const handleSendInvite = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setSuccess('')
    setInviteLink('')
    setLoading(true)

    try {
      const response = await fetch('/api/employee-invites', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email })
      })

      const data = await response.json()

      if (response.ok) {
        setSuccess('Invite sent successfully!')
        setInviteLink(data.inviteLink)
        setEmail('')
      } else {
        setError(data.error || 'Failed to send invite')
      }
    } catch (err) {
      console.error('Error sending invite:', err)
      setError('An error occurred. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteLink)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (status === "loading") {
    return <div className="flex items-center justify-center min-h-screen">Loading...</div>
  }

  return (
    <SidebarProvider>
      <AppSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbLink href="/dashboard/admin">Admin</BreadcrumbLink>
                </BreadcrumbItem>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>Employee Invites</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-5 px-4 sm:gap-6 sm:px-6 pt-5">
          <div>
            <h1 className="text-2xl font-bold text-white mb-1">Employee Invites</h1>
            <p className="text-sm text-white/40">
              Send invite links to new employees to join the team
            </p>
          </div>

          <Card className="bg-[#0a0a0a] border-white/6 p-6 max-w-2xl">
            <form onSubmit={handleSendInvite} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-white">Employee Email</Label>
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-white/40 h-4 w-4" />
                    <Input
                      id="email"
                      type="email"
                      placeholder="employee@example.com"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      required
                      className="pl-10 bg-white/5 border-white/10 placeholder:text-white/40"
                    />
                  </div>
                  <Button
                    type="submit"
                    disabled={loading}
                    className="bg-[#9DBD61] hover:bg-[#b5d475] text-black"
                  >
                    {loading ? (
                      <>Sending...</>
                    ) : (
                      <>
                        <Send className="h-4 w-4 mr-2" />
                        Send Invite
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {error && (
                <div className="flex items-center gap-2 p-3 bg-red-500/10 border border-red-500/20 rounded-lg">
                  <AlertCircle className="h-4 w-4 text-red-400" />
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              {success && (
                <div className="flex items-center gap-2 p-3 bg-green-500/10 border border-green-500/20 rounded-lg">
                  <CheckCircle className="h-4 w-4 text-green-400" />
                  <p className="text-sm text-green-400">{success}</p>
                </div>
              )}

              {inviteLink && (
                <div className="space-y-2 p-4 bg-white/5 border border-white/10 rounded-lg">
                  <Label className="text-white/60 text-sm">Invite Link</Label>
                  <div className="flex gap-2">
                    <Input
                      value={inviteLink}
                      readOnly
                      className="bg-white/5 border-white/10 text-white text-sm"
                    />
                    <Button
                      type="button"
                      onClick={handleCopyLink}
                      variant="outline"
                      className="border-white/10 text-white hover:bg-white/10"
                    >
                      {copied ? (
                        <>
                          <CheckCircle className="h-4 w-4 mr-2" />
                          Copied
                        </>
                      ) : (
                        <>
                          <Copy className="h-4 w-4 mr-2" />
                          Copy
                        </>
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-white/40">
                    Share this link with the employee. The link expires in 7 days.
                  </p>
                </div>
              )}
            </form>
          </Card>

          <Card className="bg-[#0a0a0a] border-white/6 p-6 max-w-2xl">
            <h3 className="text-lg font-semibold text-white mb-3">How it works</h3>
            <ol className="space-y-2 text-sm text-white/60 list-decimal list-inside">
              <li>Enter the employee's email address and click "Send Invite"</li>
              <li>Copy the invite link and share it with the employee</li>
              <li>Employee clicks the link to verify their email and set a password</li>
              <li>Employee can then login from the login page</li>
              <li>Employee will be redirected to their dashboard</li>
            </ol>
          </Card>
        </div>
      </SidebarInset>
    </SidebarProvider>
  )
}
