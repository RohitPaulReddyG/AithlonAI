
"use client";

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation'; // Added usePathname
import { useAppContext } from '@/context/AppContext';

interface UseAuthRedirectOptions {
  requireAuth?: boolean;
  requireOnboarding?: boolean;
  loginPath?: string;
  onboardingPath?: string;
  dashboardPath?: string;
}

export function useAuthRedirect({
  requireAuth = true,
  requireOnboarding = false,
  loginPath = '/login',
  onboardingPath = '/onboarding',
  dashboardPath = '/dashboard',
}: UseAuthRedirectOptions = {}) {
  const router = useRouter();
  const pathname = usePathname(); // Get current pathname using usePathname hook
  const { currentUser, userProfile, authLoading } = useAppContext();

  useEffect(() => {
    if (authLoading) {
      return; // Wait until authentication state is resolved
    }

    if (requireAuth && !currentUser) {
      router.replace(loginPath);
      return;
    }

    if (currentUser && requireOnboarding && !userProfile) {
      router.replace(onboardingPath);
      return;
    }
    
    // If on login/signup page but already logged in
    if ((pathname === loginPath || pathname === '/signup') && currentUser) { // Use pathname from usePathname()
        if (userProfile) {
            router.replace(dashboardPath);
        } else {
            router.replace(onboardingPath);
        }
    }

  }, [currentUser, userProfile, authLoading, requireAuth, requireOnboarding, loginPath, onboardingPath, dashboardPath, router, pathname]); // Added pathname to dependency array
}

