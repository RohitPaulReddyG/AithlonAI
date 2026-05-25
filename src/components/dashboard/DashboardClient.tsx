
"use client";

import { useAppContext } from "@/context/AppContext";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { generateDailyWorkoutPlan } from "@/ai/flows/generate-daily-workout-plan";
import { providePersonalizedFeedback } from "@/ai/flows/provide-personalized-feedback";
import type { DailyWorkoutPlan, PersonalizedAIFeedback, WorkoutLog, Exercise, UserPRData, SelectedExercisesPayload } from "@/types";
import { useToast } from "@/hooks/use-toast";
import { useEffect, useState } from "react";
import { useRouter }  from "next/navigation";
import { BarChart, BotMessageSquare, CalendarPlus, Edit, Loader2, PlusCircle, RefreshCcw, PlaySquare, Target, Activity, LogOut, History as HistoryIcon, Goal, Image as ImageIcon, Trophy } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { Checkbox } from "@/components/ui/checkbox";
import {
  ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart"
import { Bar, BarChart as RechartsBarChart, CartesianGrid, XAxis, YAxis, ResponsiveContainer, Legend } from "recharts"
import Link from "next/link";
import { ScrollArea } from "@/components/ui/scroll-area";


const chartConfig = {
  weight: {
    label: "Weight (kg)",
    color: "hsl(var(--primary))",
  },
  reps: {
    label: "Reps",
    color: "hsl(var(--accent))",
  },
} satisfies ChartConfig;


export function DashboardClient() {
  const {
    currentUser,
    userProfile,
    dailyWorkoutPlan, setDailyWorkoutPlan,
    workoutLogs,
    aiFeedback, setAIFeedback,
    userPRs,
    signOutUser,
    setSelectedExercisesForLog 
  } = useAppContext();
  const { toast } = useToast();
  const router = useRouter();
  const [currentDate, setCurrentDate] = useState('');
  const [exerciseCompletionStatus, setExerciseCompletionStatus] = useState<Record<number, boolean>>({});
  
  const [isGeneratingPlan, setIsGeneratingPlan] = useState(false);
  const [isFetchingFeedback, setIsFetchingFeedback] = useState(false);

  useEffect(() => {
    setCurrentDate(new Date().toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }));
  }, []);

  useEffect(() => {
    if (dailyWorkoutPlan?.exercises) {
      const initialStatus: Record<number, boolean> = {};
      dailyWorkoutPlan.exercises.forEach((_, index) => {
        initialStatus[index] = false;
      });
      setExerciseCompletionStatus(initialStatus);
    } else {
      setExerciseCompletionStatus({});
    }
  }, [dailyWorkoutPlan]);

  if (!currentUser || !userProfile) {
    return (
        <div className="flex items-center justify-center min-h-screen">
            <Loader2 className="h-12 w-12 animate-spin text-primary" />
             <p className="ml-2">Loading user data...</p>
        </div>
    );
  }

  const handleLogThisWorkout = () => {
    let exercisesToLog: Exercise[] = [];
    let planIdForLog: string | undefined = undefined;

    if (dailyWorkoutPlan && dailyWorkoutPlan.exercises.length > 0) {
      exercisesToLog = dailyWorkoutPlan.exercises.filter((_, index) => exerciseCompletionStatus[index] || false);
      // If any exercises are selected from the current plan, associate this log with the plan
      if (exercisesToLog.length > 0) {
        planIdForLog = dailyWorkoutPlan.id;
      }
    }
    
    const selectionPayload: SelectedExercisesPayload = {
      exercises: exercisesToLog,
      sourcePlanId: planIdForLog 
    };
    setSelectedExercisesForLog(selectionPayload);

    if (exercisesToLog.length === 0 && dailyWorkoutPlan) {
        toast({ title: "Logging Custom Workout", description: "No exercises selected from the plan. You can add exercises manually.", variant: "default" });
    } else if (exercisesToLog.length === 0 && !dailyWorkoutPlan) {
        toast({ title: "Logging New Workout", description: "Add exercises to your log manually.", variant: "default" });
    }
    router.push('/log-workout');
  };

  const handleGenerateWorkoutPlan = async () => {
    if (!userProfile) return;
    setIsGeneratingPlan(true);
    try {
      const input = {
        age: userProfile.age,
        gender: userProfile.gender,
        weight: userProfile.weight,
        height: userProfile.height,
        fitnessGoals: userProfile.goals,
        equipmentAccess: userProfile.equipmentAccess,
        injuriesOrRestrictions: userProfile.injuriesOrRestrictions || "None",
        pastTrainingExperience: userProfile.pastTrainingExperience,
      };
      const result = await generateDailyWorkoutPlan(input);
      const newPlan: DailyWorkoutPlan = {
        id: new Date().toISOString(), 
        title: result.title,
        warmUp: result.warmUp,
        exercises: result.exercises.map(ex => ({ name: ex.name, setsReps: ex.setsReps, rest: ex.rest })),
        coolDown: result.coolDown,
        notes: result.notes,
        planImageUrl: result.planImageUrl,
      };
      await setDailyWorkoutPlan(newPlan); 
      toast({ title: "Workout Plan Generated!", description: "Your daily workout plan is ready." });
    } catch (error: any) {
      console.error("Error in workout plan generation or saving process:", error);
      const errorMessage = error.message || "An unexpected error occurred.";
      if (errorMessage.toLowerCase().includes("save") || errorMessage.toLowerCase().includes("firestore") || errorMessage.toLowerCase().includes("cloud")) {
         toast({ title: "Save Error", description: `Workout plan generated but failed to save: ${errorMessage}`, variant: "destructive" });
      } else {
         toast({ title: "Generation Error", description: `Could not generate workout plan: ${errorMessage}`, variant: "destructive" });
      }
    } finally {
      setIsGeneratingPlan(false);
    }
  };

  const handleGetAIFeedback = async () => {
    if (!userProfile) return;
    setIsFetchingFeedback(true);
    try {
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
        goalAdjustmentSuggestion: result.goalAdjustmentSuggestion,
        userId: currentUser.uid,
      };
      await setAIFeedback(newFeedback);
      toast({ title: "AI Feedback Received!", description: "Your personalized feedback is here." });
    } catch (error: any) {
      console.error("Error getting AI feedback:", error);
      toast({ title: "AI Error", description: `Could not get AI feedback: ${error.message || "Unknown error"}`, variant: "destructive" });
    } finally {
      setIsFetchingFeedback(false);
    }
  };

  const weightProgressData = workoutLogs
    .filter(log => !log.skipped && log.completedExercises.length > 0 && log.completedExercises[0].sets.length > 0)
    .map(log => ({
        date: new Date(log.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
        weight: log.completedExercises[0].sets[0].weight || 0 
    }))
    .slice(-7);


  const workoutStreak = workoutLogs.reduce((acc, log) => {
    if (!log.skipped) acc.currentStreak++; else acc.currentStreak = 0;
    if (acc.currentStreak > acc.longestStreak) acc.longestStreak = acc.currentStreak;
    return acc;
  }, { currentStreak: 0, longestStreak: 0});

  const prEntries = Object.entries(userPRs || {});


  return (
    <div className="space-y-6">
      <Card className="shadow-lg glass-card glass-card-hover border-none relative overflow-hidden">
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span className="text-3xl">Welcome, {userProfile.trainingPersona ? userProfile.trainingPersona.split(' ')[0].replace(/,$/, '') : 'Fitness Enthusiast'}!</span>
            <div className="flex gap-2">
                <Button variant="outline" size="sm" asChild className="transition-all duration-300 hover:scale-[1.05] hover:border-primary/50">
                    <Link href="/onboarding"><Edit className="mr-2 h-4 w-4" /> Edit Profile</Link>
                </Button>
                <Button variant="ghost" size="sm" className="transition-all duration-300 hover:bg-destructive/10 hover:text-destructive" onClick={async () => { await signOutUser(); router.push('/login');}}>
                    <LogOut className="mr-2 h-4 w-4" /> Logout
                </Button>
            </div>
          </CardTitle>
          <CardDescription className="text-md">
            Your AI training persona: {userProfile.trainingPersona || "Not generated yet."}
          </CardDescription>
        </CardHeader>
      </Card>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <Card className="lg:col-span-2 shadow-lg glass-card glass-card-hover border-none">
          <CardHeader>
            <CardTitle className="flex items-center"><CalendarPlus className="mr-3 h-7 w-7 text-primary"/>Today's Workout Plan</CardTitle>
            <CardDescription className="text-sm">{currentDate}</CardDescription>
          </CardHeader>
          <CardContent>
            {isGeneratingPlan && !dailyWorkoutPlan ? (
              <div className="flex items-center justify-center py-10">
                <Loader2 className="w-16 h-16 text-primary mx-auto mb-4 animate-spin" />
                <p className="ml-2 text-muted-foreground">Generating your plan...</p>
              </div>
            ) : dailyWorkoutPlan ? (
              <div className="space-y-4">
                {dailyWorkoutPlan.planImageUrl && (
                  <div className="mb-6">
                    <img
                      src={dailyWorkoutPlan.planImageUrl}
                      alt="Inspirational workout theme"
                      className="w-full h-64 object-cover rounded-lg shadow-md border"
                      data-ai-hint="fitness motivation"
                    />
                  </div>
                )}
                <h3 className="text-2xl font-semibold text-primary">{dailyWorkoutPlan.title}</h3>
                {dailyWorkoutPlan.warmUp && (
                  <div>
                    <h4 className="font-medium text-lg">Warm-up:</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{dailyWorkoutPlan.warmUp}</p>
                  </div>
                )}
                <div>
                  <h4 className="font-medium text-lg mb-2">Exercises:</h4>
                  <ul className="space-y-3">
                    {dailyWorkoutPlan.exercises.map((exercise, index) => (
                      <li key={index} className="flex items-start space-x-3 p-3 border rounded-md bg-secondary/20 hover:bg-secondary/30 transition-colors">
                        <Checkbox
                          id={`exercise-${index}`}
                          checked={exerciseCompletionStatus[index] || false}
                          onCheckedChange={(checked) => {
                            setExerciseCompletionStatus(prev => ({ ...prev, [index]: !!checked }));
                          }}
                          className="mt-1 border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                        />
                        <label htmlFor={`exercise-${index}`} className="flex-1 cursor-pointer">
                          <div className="font-semibold text-md">{exercise.name}</div>
                          <div className="text-xs text-muted-foreground">{exercise.setsReps}</div>
                          {exercise.rest && <div className="text-xs text-muted-foreground">Rest: {exercise.rest}</div>}
                        </label>
                      </li>
                    ))}
                  </ul>
                </div>
                 {dailyWorkoutPlan.coolDown && (
                  <div>
                    <h4 className="font-medium text-lg">Cool-down:</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{dailyWorkoutPlan.coolDown}</p>
                  </div>
                )}
                {dailyWorkoutPlan.notes && (
                  <div>
                    <h4 className="font-medium text-lg">Notes:</h4>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{dailyWorkoutPlan.notes}</p>
                  </div>
                )}
                <Button
                    onClick={handleLogThisWorkout}
                    className="mt-6 w-full md:w-auto text-base py-5 btn-premium font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30"
                  >
                  <PlusCircle className="mr-2 h-5 w-5" /> Log Workout Session
                </Button>
              </div>
            ) : (
              <div className="text-center py-10">
                <ImageIcon className="w-16 h-16 text-primary mx-auto mb-4 opacity-70" />
                <p className="text-muted-foreground text-lg">No workout plan generated for today yet.</p>
                <p className="text-muted-foreground">Click the button below to get started!</p>
                 <Button
                    onClick={handleLogThisWorkout}
                    className="mt-6 w-full md:w-auto text-base py-5"
                  >
                  <PlusCircle className="mr-2 h-5 w-5" /> Log Manually
                </Button>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button
              onClick={handleGenerateWorkoutPlan}
              disabled={isGeneratingPlan}
              className="w-full btn-premium py-6 font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30"
            >
              {isGeneratingPlan ? (
                <Loader2 className="mr-2 h-5 w-5 animate-spin flex-shrink-0" />
              ) : (
                <RefreshCcw className="mr-2 h-5 w-5 flex-shrink-0" />
              )}
              <span className="whitespace-normal text-center leading-tight text-lg py-4">
                {dailyWorkoutPlan
                  ? "Regenerate Today's Workout"
                  : "Generate Today's Workout"}
              </span>
            </Button>
          </CardFooter>
        </Card>

        <Card className="shadow-lg glass-card glass-card-hover border-none">
          <CardHeader>
            <CardTitle className="flex items-center"><BotMessageSquare className="mr-3 h-7 w-7 text-primary"/>AI Coach Feedback</CardTitle>
            <CardDescription className="text-sm">Personalized insights from your AI coach.</CardDescription>
          </CardHeader>
          <CardContent>
            {isFetchingFeedback && !aiFeedback ? (
                 <div className="flex items-center justify-center py-10">
                    <Loader2 className="w-16 h-16 text-primary mx-auto mb-4 animate-spin" />
                    <p className="ml-2 text-muted-foreground">Fetching feedback...</p>
                  </div>
            ) : aiFeedback ? (
              <div className="space-y-3 p-3 bg-secondary/20 rounded-md">
                <div>
                    <p className="text-md font-semibold">Coach says:</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{aiFeedback.feedback}</p>
                </div>
                {aiFeedback.planAdjustmentSuggestion && (
                  <>
                    <p className="text-md font-semibold mt-2">Plan Adjustments:</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{aiFeedback.planAdjustmentSuggestion}</p>
                  </>
                )}
                {aiFeedback.goalAdjustmentSuggestion && (
                  <div className="mt-3 pt-3 border-t border-primary/20">
                    <p className="text-md font-semibold flex items-center"><Goal className="mr-2 h-5 w-5 text-primary" /> Goal Suggestions:</p>
                    <p className="text-sm text-muted-foreground whitespace-pre-wrap">{aiFeedback.goalAdjustmentSuggestion}</p>
                  </div>
                )}
                 <p className="text-xs text-muted-foreground/70 text-right pt-2">Generated: {new Date(aiFeedback.dateGenerated).toLocaleDateString()}</p>
              </div>
            ) : (
               <div className="text-center py-10">
                <BotMessageSquare className="w-16 h-16 text-primary mx-auto mb-4 opacity-50" />
                <p className="text-muted-foreground">No feedback available yet.</p>
                <p className="text-muted-foreground text-xs">Complete some workouts and then request feedback!</p>
              </div>
            )}
          </CardContent>
          <CardFooter>
            <Button onClick={handleGetAIFeedback} disabled={isFetchingFeedback || workoutLogs.length === 0} className="w-full text-base py-5 btn-premium font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30">
               {isFetchingFeedback ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <BotMessageSquare className="mr-2 h-4 w-4" />}
              {aiFeedback ? "Get Updated Feedback" : "Get AI Feedback"}
            </Button>
          </CardFooter>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="shadow-lg glass-card glass-card-hover border-none">
          <CardHeader>
            <CardTitle className="flex items-center text-2xl"><BarChart className="mr-3 h-7 w-7 text-primary"/>Your Progress</CardTitle>
            <CardDescription className="text-sm">Track your fitness journey and achievements.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="p-4 border rounded-md bg-secondary/10">
                <h4 className="font-semibold mb-2 text-md">Workout Streak</h4>
                <Progress value={(workoutStreak.currentStreak / (workoutStreak.longestStreak || Math.max(5, workoutStreak.currentStreak))) * 100} className="w-full h-4" />
                <p className="text-sm text-muted-foreground mt-1">Current: {workoutStreak.currentStreak} days (Longest: {workoutStreak.longestStreak} days)</p>
              </div>
               <div className="p-4 border rounded-md bg-secondary/10">
                  <h4 className="font-semibold mb-2 text-md">Overall Activity</h4>
                  <p className="text-lg font-bold text-primary">{workoutLogs.filter(l => !l.skipped).length} workouts logged</p>
                  {workoutLogs.length > 0 && workoutLogs.find(l => !l.skipped) ? (
                      <p className="text-xs text-muted-foreground">Last workout: {new Date(workoutLogs.find(l=>!l.skipped)!.date).toLocaleDateString()}</p>
                  ) : (
                      <p className="text-xs text-muted-foreground">No workouts logged yet.</p>
                  )}
              </div>
            </div>

            <div>
              <h4 className="font-semibold mb-2 text-lg">Weight Lifted Progress (Sample: First Exercise, Last 7 Workouts)</h4>
              {weightProgressData.length > 0 ? (
                <ChartContainer config={chartConfig} className="h-[250px] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                      <RechartsBarChart accessibilityLayer data={weightProgressData} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis
                          dataKey="date"
                          tickLine={false}
                          axisLine={false}
                          tickMargin={8}

                      />
                      <YAxis tickLine={false} axisLine={false} tickMargin={8} domain={['auto', 'auto']}/>
                      <ChartTooltip content={<ChartTooltipContent />} cursor={{fill: 'hsl(var(--muted))'}} />
                      <Legend />
                      <Bar dataKey="weight" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={30} />
                      </RechartsBarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              ) : (
                <div className="text-center py-12 border rounded-md bg-muted/30">
                  <Activity className="mx-auto h-16 w-16 text-muted-foreground opacity-60" />
                  <p className="mt-3 text-md text-muted-foreground">Log workouts to see progress here.</p>
                  <p className="text-xs text-muted-foreground">Chart shows weight lifted for the first exercise of your last 7 workouts.</p>
                </div>
              )}
            </div>
          </CardContent>
          <CardFooter className="flex flex-wrap justify-center gap-4 md:justify-between items-center pt-4 border-t">
              <Button variant="default" asChild className="text-base py-5 px-6 btn-premium">
                  <Link href="/log-workout"><PlusCircle className="mr-2 h-5 w-5" />Log New Workout</Link>
              </Button>
              <Button variant="outline" asChild className="text-base py-5 px-6">
                  <Link href="/exercises"><PlaySquare className="mr-2 h-5 w-5" />Browse Exercises</Link>
              </Button>
              <Button variant="outline" asChild className="text-base py-5 px-6">
                  <Link href="/history"><HistoryIcon className="mr-2 h-5 w-5" />View Full History</Link>
              </Button>
          </CardFooter>
        </Card>

        <Card className="shadow-lg glass-card glass-card-hover border-none">
          <CardHeader>
            <CardTitle className="flex items-center text-2xl">
              <Trophy className="mr-3 h-7 w-7 text-primary" />
              Personal Records
            </CardTitle>
            <CardDescription className="text-sm">Your best lifts for various rep counts.</CardDescription>
          </CardHeader>
          <CardContent>
            {prEntries.length > 0 ? (
              <ScrollArea className="h-[380px] pr-3"> {}
                <div className="space-y-4">
                  {prEntries.map(([exerciseName, exercisePRs]) => (
                    <div key={exerciseName} className="p-3 border rounded-md bg-secondary/10">
                      <h4 className="font-semibold text-lg text-primary">{exerciseName}</h4>
                      <ul className="mt-1 space-y-1">
                        {Object.entries(exercisePRs).map(([reps, prDetail]) => (
                          <li key={reps} className="text-sm text-muted-foreground">
                            <span className="font-medium text-foreground">{reps} reps:</span> {prDetail.weight}kg
                            <span className="text-xs"> (on {new Date(prDetail.date).toLocaleDateString()})</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            ) : (
              <div className="text-center py-12 border rounded-md bg-muted/30">
                <Trophy className="mx-auto h-16 w-16 text-muted-foreground opacity-60" />
                <p className="mt-3 text-md text-muted-foreground">No personal records logged yet.</p>
                <p className="text-xs text-muted-foreground">Log your workouts to start tracking your PRs!</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
