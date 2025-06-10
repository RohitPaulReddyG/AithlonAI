
"use client";
import { WorkoutHistoryClient } from "@/components/history/WorkoutHistoryClient";
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useAppContext } from "@/context/AppContext";
import { Loader2 } from "lucide-react";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function HistoryPage() {
  useAuthRedirect({ requireAuth: true, requireOnboarding: true });
  const { currentUser, userProfile, workoutLogs, authLoading, isLoading: contextIsLoading } = useAppContext();

  if (authLoading || contextIsLoading || !currentUser || !userProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  return (
    <div className="container mx-auto py-10 space-y-6">
      <Card className="shadow-none border-none bg-transparent">
        <CardHeader className="px-0">
          <CardTitle className="text-3xl font-bold tracking-tight">Workout History</CardTitle>
          <CardDescription>Review your past training sessions and progress.</CardDescription>
        </CardHeader>
      </Card>
      <WorkoutHistoryClient workoutLogs={workoutLogs} />
    </div>
  );
}

