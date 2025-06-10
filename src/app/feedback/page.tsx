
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
      // Pass more logs if available for better trend analysis, e.g., last 10-20 if practical.
      const logsString = workoutLogs.length > 0 ? JSON.stringify(workoutLogs.slice(0, 10)) : "No recent workouts logged.";
      const weeklySummary = `User has completed ${workoutLogs.filter(log => !log.skipped && new Date(log.date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length} workouts this week.`;
      const skippedSessions = workoutLogs.filter(log => log.skipped && new Date(log.date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;

      const input = {
        workoutLogs: logsString,
        weeklySummary: weeklySummary,
        skippedSessions: skippedSessions,
        userFitnessGoal: userProfile.goals,
      };
      const result = await providePersonalizedFeedback(input);
      const newFeedback: PersonalizedAIFeedback = {
        dateGenerated: new Date().toISOString(),
        feedback: result.feedback,
        planAdjustmentSuggestion: result.planAdjustmentSuggestion,
        goalAdjustmentSuggestion: result.goalAdjustmentSuggestion, // Include new field
        userId: currentUser.uid, 
      };
      await setAIFeedback(newFeedback); 
      toast({ title: "AI Feedback Received!", description: "Your personalized feedback is here." });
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
