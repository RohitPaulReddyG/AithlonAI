
"use client";

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppContext } from '@/context/AppContext';
import { Loader2, AlertTriangle } from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const { currentUser, userProfile, authLoading, appFirebaseInitializationError } = useAppContext();

  useEffect(() => {
    // If there's a firebase init error, don't attempt redirects, let the error message show.
    if (appFirebaseInitializationError) {
      return;
    }

    if (authLoading) {
      return; // Wait for auth state to resolve
    }

    if (!currentUser) {
      router.replace('/login');
    } else if (!userProfile) { // currentUser exists, but no profile (not onboarded)
      router.replace('/onboarding');
    } else { // currentUser and userProfile exist
      router.replace('/dashboard');
    }
  }, [currentUser, userProfile, authLoading, router, appFirebaseInitializationError]);

  if (appFirebaseInitializationError) {
    const errorMessage = appFirebaseInitializationError.message.toLowerCase();
    const isOfflineError = errorMessage.includes("offline") || errorMessage.includes("unavailable");

    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-background text-center">
        <AlertTriangle className="h-16 w-16 text-destructive mb-4" />
        <h1 className="text-2xl font-bold text-destructive mb-2">Application Initialization Error</h1>
        {isOfflineError ? (
          <>
            <p className="text-muted-foreground mb-1">
              The application could not connect to the database. The service might be temporarily unavailable or the client is offline.
            </p>
            <p className="text-sm text-muted-foreground">
              Error details: {appFirebaseInitializationError.message}
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              Please check your internet connection and ensure that Firebase Firestore services are operational for your project.
              Also, verify network access from your Vercel deployment environment to Google Cloud services.
            </p>
          </>
        ) : (
          <>
            <p className="text-muted-foreground mb-1">
              Core services could not be initialized. This is often due to missing
              Firebase environment variables in the deployment settings.
            </p>
            <p className="text-sm text-muted-foreground">
              Error details: {appFirebaseInitializationError.message}
            </p>
            <p className="mt-4 text-xs text-muted-foreground">
              Please check your Vercel project's environment variable configuration and ensure a new deployment has been triggered.
            </p>
          </>
        )}
      </div>
    );
  }

  // Show a loading indicator while checking auth/profile and redirecting
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4 bg-background">
      <Loader2 className="h-16 w-16 animate-spin text-primary mb-4" />
      <p className="text-muted-foreground">Loading your Aithlon experience...</p>
    </div>
  );
}
