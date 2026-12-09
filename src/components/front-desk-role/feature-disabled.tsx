"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { AlertCircle } from 'lucide-react';

export function FeatureDisabled() {
  const router = useRouter();

  useEffect(() => {
    // Redirect back to main dashboard after a short delay
    const timer = setTimeout(() => {
      router.push('/dashboard/front-desk-role');
    }, 3000);

    return () => clearTimeout(timer);
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center bg-white text-neutral-900 dark:bg-black dark:text-neutral-100">
      <div className="text-center max-w-md px-6">
        <div className="w-16 h-16 rounded-full bg-amber-100 dark:bg-amber-950/30 flex items-center justify-center mx-auto mb-4">
          <AlertCircle className="w-8 h-8 text-amber-600 dark:text-amber-400" />
        </div>
        <h1 className="text-2xl font-semibold mb-2 text-neutral-900 dark:text-neutral-100">
          Feature Temporarily Disabled
        </h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
          This section is currently unavailable. For now, please use the Clock In/Out feature from the main dashboard.
        </p>
        <p className="text-xs text-neutral-400 dark:text-neutral-500">
          Redirecting to main dashboard...
        </p>
      </div>
    </div>
  );
}
