
"use client";
import { LogWorkoutForm } from "@/components/log-workout/LogWorkoutForm";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useAppContext } from "@/context/AppContext";
import { Loader2 } from "lucide-react";

export default function LogWorkoutPage() {
  useAuthRedirect({ requireAuth: true, requireOnboarding: true });
  const { currentUser, userProfile, authLoading, isLoading: contextIsLoading } = useAppContext();

  if (authLoading || contextIsLoading || !currentUser || !userProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-10">
      <LogWorkoutForm />
    </div>
  );
}
