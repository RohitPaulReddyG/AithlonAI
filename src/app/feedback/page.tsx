
"use client";

import { useAppContext } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { providePersonalizedFeedback } from "@/ai/flows/provide-personalized-feedback";
import type { PersonalizedAIFeedback } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { BotMessageSquare, Loader2, Lightbulb, Goal } from "lucide-react"; // Added Goal icon
import { useAuthRedirect } from "@/hooks/useAuthRedirect";
import { useRouter } from "next/navigation";


export default function FeedbackPage() {
  useAuthRedirect({ requireAuth: true, requireOnboarding: true });
  const { 
    currentUser, 
    userProfile, 
    workoutLogs, 
    aiFeedback, setAIFeedback,
    isLoading, setIsLoading,
    authLoading 
  } = useAppContext();
  const { toast } = useToast();
  const router = useRouter();


  if (authLoading || isLoading || !currentUser || !userProfile) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
      </div>
    );
  }
  
  const handleGetAIFeedback = async () => {
    if (!userProfile || !currentUser) return;
    setIsLoading(true);
    try {
      const now = Date.now();
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
      const thisWeekLogs = workoutLogs.filter(log => new Date(log.date).getTime() > oneWeekAgo);
      const completedThisWeek = thisWeekLogs.filter(l => !l.skipped).length;
      const skippedSessions   = thisWeekLogs.filter(l => l.skipped).length;

      const recentLogs = workoutLogs.filter(l => !l.skipped).slice(0, 8);
      const workoutSummary = recentLogs.length === 0
        ? "No workout sessions logged yet."
        : recentLogs.map(log => {
            const dateStr = new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
            const exercises = log.completedExercises.map(ex => {
              const sets = ex.sets.map(s => `${s.reps}r×${s.weight}kg`).join(', ');
              return `  • ${ex.exerciseName}: ${sets}`;
            }).join('\n');
            const meta = [
              log.duration ? `${log.duration} min` : null,
              log.caloriesBurned ? `${log.caloriesBurned} kcal` : null,
            ].filter(Boolean).join(', ');
            return `${dateStr}${meta ? ` (${meta})` : ''}\n${exercises}`;
          }).join('\n\n');

      const weeklySummary = `This week: ${completedThisWeek} session${completedThisWeek !== 1 ? 's' : ''} completed, ${skippedSessions} skipped.`;

      const result = await providePersonalizedFeedback({
        workoutSummary,
        weeklySummary,
        skippedSessions,
        userFitnessGoal: userProfile.goals,
      });

      const newFeedback: PersonalizedAIFeedback = {
        dateGenerated: new Date().toISOString(),
        feedback: result.feedback,
        planAdjustmentSuggestion: result.planAdjustmentSuggestion,
        goalAdjustmentSuggestion: result.goalAdjustmentSuggestion,
        userId: currentUser.uid,
      };
      await setAIFeedback(newFeedback);
      toast({ title: "AI Feedback Ready!", description: "Your personalised coaching insights are here." });
    } catch (error) {
      console.error("Error getting AI feedback:", error);
      toast({ title: "Error", description: "Could not get AI feedback.", variant: "destructive" });
    } finally {
      setIsLoading(false);
    }
  };


  return (
    <div className="container mx-auto py-10">
      <Card className="max-w-2xl mx-auto shadow-xl">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center">
            <BotMessageSquare className="mr-3 h-8 w-8 text-primary" />
            Your AI Fitness Coach
          </CardTitle>
          <CardDescription>
            Get personalized feedback, trend analysis, and suggestions based on your workout history and goals.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {aiFeedback ? (
            <div className="p-4 border rounded-lg bg-secondary/30 space-y-4 shadow">
              <div>
                <h4 className="font-semibold text-lg flex items-center"><Lightbulb className="mr-2 h-5 w-5 text-yellow-500" />Coach's Insights:</h4>
                <p className="text-muted-foreground whitespace-pre-wrap">{aiFeedback.feedback}</p>
              </div>
              {aiFeedback.planAdjustmentSuggestion && (
                <div>
                  <h4 className="font-semibold text-lg">Suggested Plan Adjustments:</h4>
                  <p className="text-muted-foreground whitespace-pre-wrap">{aiFeedback.planAdjustmentSuggestion}</p>
                </div>
              )}
              {aiFeedback.goalAdjustmentSuggestion && (
                 <div className="mt-3 pt-3 border-t border-primary/20">
                  <h4 className="font-semibold text-lg flex items-center"><Goal className="mr-2 h-5 w-5 text-primary" />Goal Adjustment Suggestions:</h4>
                  <p className="text-muted-foreground whitespace-pre-wrap">{aiFeedback.goalAdjustmentSuggestion}</p>
                </div>
              )}
              <p className="text-xs text-muted-foreground text-right">
                Feedback generated on: {new Date(aiFeedback.dateGenerated).toLocaleString()}
              </p>
            </div>
          ) : (
            <div className="text-center py-8">
              <BotMessageSquare className="mx-auto h-16 w-16 text-muted-foreground opacity-50" />
              <p className="mt-4 text-muted-foreground">
                {workoutLogs.length > 0 
                  ? "Ready for some advanced feedback? Click the button below."
                  : "Log some workouts to enable AI coaching!"}
              </p>
            </div>
          )}
        </CardContent>
        <CardFooter>
          <Button 
            onClick={handleGetAIFeedback} 
            disabled={isLoading || workoutLogs.length === 0} 
            className="w-full text-lg py-6"
          >
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <BotMessageSquare className="mr-2 h-5 w-5" />}
            {aiFeedback ? "Get Updated Feedback" : "Get AI Feedback"}
          </Button>
        </CardFooter>
      </Card>
    </div>
  );
}
