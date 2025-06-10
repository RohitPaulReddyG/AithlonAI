
"use client";
import { OnboardingForm } from "@/components/onboarding/OnboardingForm";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useAppContext } from "@/context/AppContext";
import { Loader2 } from "lucide-react";
// useRouter and useEffect are no longer needed here for the redirect
// import { useRouter } from "next/navigation";
// import { useEffect } from "react";

export default function OnboardingPage() {
  useAuthRedirect({ requireAuth: true, requireOnboarding: false }); // Redirects if not logged in
  const { currentUser, authLoading } = useAppContext();
  // const router = useRouter(); // No longer needed for redirect
  // const { isOnboarded } = useAppContext(); // isOnboarded is not directly used for logic here anymore

  // This useEffect was causing the redirect. It's removed so users can always access this page to edit their profile.
  // useEffect(() => {
  //   if (!authLoading && currentUser && isOnboarded) {
  //     router.replace("/dashboard");
  //   }
  // }, [authLoading, currentUser, isOnboarded, router]);

  if (authLoading) {
    // Show loader if auth is still loading.
    // useAuthRedirect also waits for authLoading, but this provides a consistent UI.
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  // If authLoading is false, and useAuthRedirect has run,
  // currentUser should be available if we reach this point.
  // If currentUser is somehow null here despite requireAuth: true, useAuthRedirect should have redirected.
  // A fallback loader/error could be added, but useAuthRedirect is primary.
  if (!currentUser) {
    // This case should ideally be handled by useAuthRedirect.
    // Showing a loader here as a fallback while redirection might be in progress or if there's a slight delay.
    return (
       <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <p className="ml-4">Verifying authentication...</p>
      </div>
    );
  }

  // If currentUser exists (and authLoading is false), render the form.
  // OnboardingForm will handle showing existing data if userProfile exists (i.e., isOnboarded is true).
  return (
    <div className="container mx-auto py-10 flex flex-col items-center justify-center min-h-[calc(100vh-8rem)]">
      <OnboardingForm />
    </div>
  );
}
