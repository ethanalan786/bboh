"use client";

import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { Separator } from "@/components/ui/separator";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Clock,
  LogIn,
  LogOut,
  Package,
  ShoppingCart,
  TrendingUp,
  Calendar,
  AlertCircle,
  CheckCircle,
} from "lucide-react";
import { EmployeeSidebar } from "@/components/employee-sidebar";
import { AlertDialog } from "@/components/shared/alert-dialog";

interface ClockRecord {
  id: string;
  clockIn: string;
  clockOut: string | null;
  notes: string | null;
}

export default function EmployeeDashboardPage() {
  const { data: session, status } = useSession();
  const router = useRouter();

  const [isClockedIn, setIsClockedIn] = useState(false);
  const [activeClock, setActiveClock] = useState<ClockRecord | null>(null);
  const [todayRecords, setTodayRecords] = useState<ClockRecord[]>([]);
  const [totalHoursToday, setTotalHoursToday] = useState("0.00");
  const [loading, setLoading] = useState(true);
  const [clockActionLoading, setClockActionLoading] = useState(false);
  const [notes, setNotes] = useState("");

  // Alert dialog state
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertTitle, setAlertTitle] = useState('');
  const [alertDescription, setAlertDescription] = useState('');
  const [alertType, setAlertType] = useState<'success' | 'error' | 'info'>('info');

  const showAlert = (title: string, description?: string, type: 'success' | 'error' | 'info' = 'info') => {
    setAlertTitle(title);
    setAlertDescription(description || '');
    setAlertType(type);
    setAlertOpen(true);
  };

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/auth/login");
    } else if (status === "authenticated" && session?.user?.role !== 'FRONT_DESK') {
      router.push("/dashboard");
    }
  }, [status, session, router]);

  useEffect(() => {
    fetchClockStatus();
  }, []);

  const fetchClockStatus = async () => {
    try {
      const response = await fetch('/api/employee-clock');
      if (response.ok) {
        const data = await response.json();
        setIsClockedIn(data.isClockedIn);
        setActiveClock(data.activeClock);
        setTodayRecords(data.todayRecords);
        setTotalHoursToday(data.totalHoursToday);
      }
    } catch (error) {
      console.error('Error fetching clock status:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleClockIn = async () => {
    setClockActionLoading(true);
    try {
      const response = await fetch('/api/employee-clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clock-in', notes })
      });

      if (response.ok) {
        await fetchClockStatus();
        setNotes("");
      } else {
        const data = await response.json();
        showAlert("Error", data.error || 'Failed to clock in', 'error');
      }
    } catch (error) {
      console.error('Error clocking in:', error);
      showAlert("Error", 'Failed to clock in', 'error');
    } finally {
      setClockActionLoading(false);
    }
  };

  const handleClockOut = async () => {
    setClockActionLoading(true);
    try {
      const response = await fetch('/api/employee-clock', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'clock-out', notes })
      });

      if (response.ok) {
        await fetchClockStatus();
        setNotes("");
      } else {
        const data = await response.json();
        showAlert("Error", data.error || 'Failed to clock out', 'error');
      }
    } catch (error) {
      console.error('Error clocking out:', error);
      showAlert("Error", 'Failed to clock out', 'error');
    } finally {
      setClockActionLoading(false);
    }
  };

  if (status === "loading" || loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-black text-white">
        <div className="text-center">
          <div className="w-8 h-8 border-2 border-white border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-sm text-neutral-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (status === "unauthenticated") return null;

  return (
    <SidebarProvider>
      <EmployeeSidebar />
      <SidebarInset>
        <header className="flex h-14 shrink-0 items-center gap-2 border-b border-[#0a0a0a]">
          <div className="flex items-center gap-2 px-4">
            <SidebarTrigger className="-ml-1" />
            <Separator orientation="vertical" className="mr-2 h-4 bg-[#0a0a0a]" />
            <Breadcrumb>
              <BreadcrumbList>
                <BreadcrumbItem>
                  <BreadcrumbPage>Employee Dashboard</BreadcrumbPage>
                </BreadcrumbItem>
              </BreadcrumbList>
            </Breadcrumb>
          </div>
        </header>

        <div className="flex flex-1 flex-col gap-6 p-6">
          {/* Clock In/Out Section */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Clock Card */}
            <Card className="bg-[#0a0a0a] border border-[#0a0a0a] p-6 lg:col-span-1">
              <div className="flex items-center gap-3 mb-6">
                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isClockedIn ? 'bg-emerald-500/20' : 'bg-blue-500/20'}`}>
                  {isClockedIn ? (
                    <LogOut className="w-6 h-6 text-emerald-400" />
                  ) : (
                    <LogIn className="w-6 h-6 text-blue-400" />
                  )}
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">
                    {isClockedIn ? 'Clock Out' : 'Clock In'}
                  </h2>
                  <p className="text-sm text-neutral-400">
                    {isClockedIn ? 'End your shift' : 'Start your shift'}
                  </p>
                </div>
              </div>

              {activeClock && (
                <div className="mb-4 p-3 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                  <p className="text-xs text-blue-400 mb-1">Clocked in at</p>
                  <p className="text-sm text-white">
                    {new Date(activeClock.clockIn).toLocaleTimeString('en-US', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
              )}

              <div className="space-y-3 mb-4">
                <Label htmlFor="notes" className="text-sm text-neutral-400">Notes (optional)</Label>
                <Input
                  id="notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Add any notes about your shift..."
                  className="bg-[#0a0a0a] border-[#0a0a0a] text-white"
                />
              </div>

              <Button
                onClick={isClockedIn ? handleClockOut : handleClockIn}
                disabled={clockActionLoading}
                className={`w-full ${isClockedIn ? 'bg-emerald-600 hover:bg-emerald-700' : 'bg-blue-600 hover:bg-blue-700'}`}
              >
                {clockActionLoading ? 'Processing...' : isClockedIn ? 'Clock Out' : 'Clock In'}
              </Button>
            </Card>

            {/* Today's Summary */}
            <Card className="bg-[#0a0a0a] border border-[#0a0a0a] p-6 lg:col-span-2">
              <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                <Calendar className="w-5 h-5 text-neutral-400" />
                Today's Summary
              </h3>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                <div className="p-4 bg-[#0a0a0a] border border-[#0a0a0a] rounded-xl">
                  <p className="text-sm text-neutral-400 mb-1">Total Hours</p>
                  <p className="text-2xl font-bold text-white">{totalHoursToday}h</p>
                </div>
                <div className="p-4 bg-[#0a0a0a] border border-[#0a0a0a] rounded-xl">
                  <p className="text-sm text-neutral-400 mb-1">Clock-ins Today</p>
                  <p className="text-2xl font-bold text-white">{todayRecords.length}</p>
                </div>
                <div className="p-4 bg-[#0a0a0a] border border-[#0a0a0a] rounded-xl">
                  <p className="text-sm text-neutral-400 mb-1">Status</p>
                  <div className="flex items-center gap-2">
                    {isClockedIn ? (
                      <>
                        <CheckCircle className="w-5 h-5 text-emerald-400" />
                        <p className="text-2xl font-bold text-emerald-400">Active</p>
                      </>
                    ) : (
                      <>
                        <Clock className="w-5 h-5 text-neutral-400" />
                        <p className="text-2xl font-bold text-neutral-400">Inactive</p>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <h4 className="text-sm font-medium text-neutral-400 mb-3">Today's Clock Records</h4>
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {todayRecords.length === 0 ? (
                  <p className="text-sm text-neutral-500 text-center py-4">No clock records today</p>
                ) : (
                  todayRecords.map((record) => (
                    <div
                      key={record.id}
                      className="flex items-center justify-between p-3 bg-[#0a0a0a] border border-[#0a0a0a] rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        {record.clockOut ? (
                          <CheckCircle className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-blue-400" />
                        )}
                        <div>
                          <p className="text-sm text-white">
                            {new Date(record.clockIn).toLocaleTimeString('en-US', {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                            {record.clockOut && (
                              <span className="text-neutral-400">
                                {' - '}
                                {new Date(record.clockOut).toLocaleTimeString('en-US', {
                                  hour: '2-digit',
                                  minute: '2-digit'
                                })}
                              </span>
                            )}
                          </p>
                          {record.notes && (
                            <p className="text-xs text-neutral-500">{record.notes}</p>
                          )}
                        </div>
                      </div>
                      {record.clockOut && (
                        <span className="text-xs text-neutral-400">
                          {((new Date(record.clockOut).getTime() - new Date(record.clockIn).getTime()) / (1000 * 60 * 60)).toFixed(2)}h
                        </span>
                      )}
                    </div>
                  ))
                )}
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="bg-[#0a0a0a] border border-[#0a0a0a] p-6 cursor-pointer hover:border-[#1a1a1a] transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-blue-500/20 flex items-center justify-center">
                  <Package className="w-6 h-6 text-blue-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">Update Inventory</h3>
                  <p className="text-sm text-neutral-400">Record stock changes and adjustments</p>
                </div>
                <TrendingUp className="w-5 h-5 text-neutral-400" />
              </div>
            </Card>

            <Card className="bg-[#0a0a0a] border border-[#0a0a0a] p-6 cursor-pointer hover:border-[#1a1a1a] transition-colors">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-xl bg-purple-500/20 flex items-center justify-center">
                  <ShoppingCart className="w-6 h-6 text-purple-400" />
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-semibold text-white">Record Sales</h3>
                  <p className="text-sm text-neutral-400">Log sales and customer transactions</p>
                </div>
                <TrendingUp className="w-5 h-5 text-neutral-400" />
              </div>
            </Card>
          </div>
        </div>
      </SidebarInset>

      <AlertDialog
        open={alertOpen}
        onOpenChange={setAlertOpen}
        title={alertTitle}
        description={alertDescription}
        type={alertType}
      />
    </SidebarProvider>
  );
}
