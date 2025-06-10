
"use client";
import { ExerciseListClient } from "@/components/exercises/ExerciseListClient";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuthRedirect } from "@/hooks/useAuthRedirect"; // No onboarding needed to view exercises
import { useAppContext } from "@/context/AppContext";
import { Loader2 } from "lucide-react";


export default function ExercisesPage() {
  useAuthRedirect({ requireAuth: true, requireOnboarding: false }); // Just need to be logged in
  const { currentUser, authLoading, isLoading: contextIsLoading } = useAppContext();

  if (authLoading || contextIsLoading || !currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />

      </div>
    );
  }

  return (
    <div className="container mx-auto space-y-6">
       <Card className="shadow-none border-none bg-transparent">
        <CardHeader className="px-0"> 
          <CardTitle className="text-3xl font-bold tracking-tight">Exercise Library</CardTitle>
          <CardDescription>Browse exercises, watch demos, and learn proper form.</CardDescription>
        </CardHeader>
      </Card>
      <ExerciseListClient />
    </div>
  );
}
