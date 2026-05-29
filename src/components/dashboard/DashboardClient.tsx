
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
      const now = Date.now();
      const oneWeekAgo = now - 7 * 24 * 60 * 60 * 1000;
      const thisWeekLogs = workoutLogs.filter(log => new Date(log.date).getTime() > oneWeekAgo);
      const completedThisWeek = thisWeekLogs.filter(l => !l.skipped).length;
      const skippedSessions   = thisWeekLogs.filter(l => l.skipped).length;

      // Build a structured plain-text summary instead of raw JSON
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
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Unknown error";
      console.error("Error getting AI feedback:", error);
      toast({ title: "AI Error", description: `Could not get feedback: ${msg}`, variant: "destructive" });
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
      <section className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pt-4 pb-2">
        <div className="flex flex-col gap-2">
          <h2 className="font-outfit font-light text-4xl text-on-surface glow-silver">
            Welcome, {userProfile.name || currentUser?.displayName || (userProfile.trainingPersona ? userProfile.trainingPersona.split(' ')[0].replace(/,$/, '') : 'Athlete')}!
          </h2>
          <p className="font-sans text-lg text-on-surface-variant max-w-2xl mt-1">
            Your performance metrics are optimal today. The AI Coach has formulated a specialized hypertrophy phase based on your recent recovery data.
          </p>
        </div>
        <div className="flex gap-2 w-full md:w-auto mt-2 md:mt-0">
          <Button variant="outline" size="sm" asChild className="transition-all duration-300 hover:scale-[1.05] hover:border-primary/50 bg-muted/20 border-border/50 text-on-surface">
            <Link href="/onboarding"><Edit className="mr-2 h-4 w-4" /> Edit Profile</Link>
          </Button>
          <Button variant="ghost" size="sm" className="transition-all duration-300 hover:bg-destructive/10 hover:text-destructive text-on-surface-variant" onClick={async () => { await signOutUser(); router.push('/login');}}>
            <LogOut className="mr-2 h-4 w-4" /> Logout
          </Button>
        </div>
      </section>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
        {/* Daily Workout Plan Card (Large Focus) */}
        <div className="glass-card rounded-xl p-8 md:col-span-8 flex flex-col justify-between min-h-[420px] relative overflow-hidden group">
          {/* Decorative background image for the card */}
          <div className="absolute inset-0 z-0 opacity-20 mix-blend-overlay transition-transform duration-700 group-hover:scale-105"
               style={{
                 backgroundImage: `url('${dailyWorkoutPlan?.planImageUrl || "https://lh3.googleusercontent.com/aida-public/AB6AXuCmbrttVyfo1MpLokIq7RQnCNkEXh0zQOznvAiB-7oxjqEbIchqpHsh0njSn7vEwbS7oNHE4X5aY3Z9Qx3Ga8RUZi3om16bufy2SpNO46KPGxf81ZlInA5iI093wcjHBrcusUzE0FnliANetH2VEz1c1SSF3x4FU_fnaMJQgVe5FRpMe4bkKdS1yeU-RwKA-6BWnTXlW72-NZGDNzdnk9SW5XYJeH0QaT2cPAvzyc82PS3WP7EL1yUbzJDg1MRj1rNVisaSSJuWDg"}')`,
                 backgroundSize: 'cover',
                 backgroundPosition: 'center'
               }}>
          </div>
          
          <div className="relative z-10 flex justify-between items-start mb-6">
            <div>
              <span className="inline-block px-3 py-1 rounded-full bg-primary/10 text-primary font-label-sm text-xs uppercase tracking-widest mb-3 backdrop-blur-sm border border-primary/20">
                Today's Focus
              </span>
              <h3 className="font-outfit font-light text-3xl text-on-surface">
                {dailyWorkoutPlan?.title || "Active Session"}
              </h3>
              <p className="font-sans text-sm text-on-surface-variant mt-1">
                {currentDate}
              </p>
            </div>
            
            <button onClick={handleLogThisWorkout} className="w-12 h-12 rounded-full bg-primary-container/20 flex items-center justify-center border border-primary/30 text-primary hover:bg-primary-container/40 transition-colors backdrop-blur-md">
              <PlaySquare className="h-6 w-6" />
            </button>
          </div>
          
          <div className="relative z-10 flex flex-col gap-4 mt-auto">
            {isGeneratingPlan && !dailyWorkoutPlan ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-8 h-8 text-primary animate-spin" />
                <p className="ml-2 text-sm text-muted-foreground">Formulating plan...</p>
              </div>
            ) : dailyWorkoutPlan ? (
              <div className="space-y-4">
                {dailyWorkoutPlan.warmUp && (
                  <div className="border-b border-border/40 pb-2">
                    <span className="text-xs text-primary uppercase tracking-widest font-semibold">Warm-up</span>
                    <p className="text-sm text-on-surface-variant line-clamp-2">{dailyWorkoutPlan.warmUp}</p>
                  </div>
                )}
                
                <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                  {dailyWorkoutPlan.exercises.map((exercise, index) => (
                    <div key={index} className="flex items-center justify-between border-b border-border/30 pb-2 last:border-0 last:pb-0">
                      <div className="flex items-center gap-3">
                        <Checkbox
                          id={`exercise-${index}`}
                          checked={exerciseCompletionStatus[index] || false}
                          onCheckedChange={(checked) => {
                            setExerciseCompletionStatus(prev => ({ ...prev, [index]: !!checked }));
                          }}
                          className="border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
                        />
                        <label htmlFor={`exercise-${index}`} className="cursor-pointer">
                          <span className="font-outfit font-light text-md text-on-surface hover:text-primary transition-colors">
                            {exercise.name}
                          </span>
                        </label>
                      </div>
                      <span className="font-sans text-xs text-on-surface-variant">{exercise.setsReps} {exercise.rest ? `• Rest: ${exercise.rest}` : ''}</span>
                    </div>
                  ))}
                </div>
                
                <div className="flex flex-col sm:flex-row gap-3 pt-2">
                  <Button
                    onClick={handleLogThisWorkout}
                    className="flex-1 text-sm py-4 btn-premium font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30"
                  >
                    <PlusCircle className="mr-2 h-4 w-4" /> Log Workout Session
                  </Button>
                  <Button
                    onClick={handleGenerateWorkoutPlan}
                    disabled={isGeneratingPlan}
                    variant="outline"
                    className="flex-1 text-sm py-4 border-border/50 hover:bg-muted/30"
                  >
                    <RefreshCcw className="mr-2 h-4 w-4" /> Regenerate Plan
                  </Button>
                </div>
              </div>
            ) : (
              <div className="text-center py-6">
                <p className="text-sm text-on-surface-variant mb-4">No workout plan formulated for today yet.</p>
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <Button onClick={handleGenerateWorkoutPlan} disabled={isGeneratingPlan} className="btn-premium font-semibold">
                    {isGeneratingPlan ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <RefreshCcw className="mr-2 h-4 w-4" />} Generate Today's Plan
                  </Button>
                  <Button onClick={handleLogThisWorkout} variant="outline" className="border-border/50">
                    Log Manually
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
        
        {/* Right Column Stack */}
        <div className="md:col-span-4 flex flex-col gap-6">
          {/* AI Coach Feedback Panel */}
          <div className="glass-panel rounded-xl p-6 flex-1 flex flex-col justify-between relative overflow-hidden">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-8 h-8 rounded-full bg-primary-container/20 flex items-center justify-center border border-primary/30">
                  <BotMessageSquare className="h-4 w-4 text-primary" />
                </div>
                <h4 className="font-outfit font-light text-md text-primary uppercase tracking-widest">Aithlon Insights</h4>
              </div>
              
              {isFetchingFeedback && !aiFeedback ? (
                <div className="flex items-center justify-center py-6">
                  <Loader2 className="w-6 h-6 animate-spin text-primary" />
                  <p className="ml-2 text-xs text-muted-foreground">Reading body metrics...</p>
                </div>
              ) : aiFeedback ? (
                <div className="space-y-4">
                  <p className="font-sans text-sm text-on-surface-variant leading-relaxed">
                    {aiFeedback.feedback}
                  </p>
                  {aiFeedback.planAdjustmentSuggestion && (
                    <div className="text-xs text-on-surface-variant border-t border-border/30 pt-2">
                      <span className="font-semibold text-primary">Adjustment:</span> {aiFeedback.planAdjustmentSuggestion}
                    </div>
                  )}
                </div>
              ) : (
                <p className="font-sans text-sm text-on-surface-variant leading-relaxed opacity-70">
                  Your sleep and training load metrics are analyzed here. Complete workouts and then request feedback to get custom suggestions.
                </p>
              )}
            </div>
            
            <div className="mt-6 pt-4 border-t border-border/30">
              <Button onClick={handleGetAIFeedback} disabled={isFetchingFeedback || workoutLogs.length === 0} className="w-full py-2 text-xs bg-primary-container/20 text-primary border border-primary/30 rounded-lg hover:bg-primary-container/30 transition-colors">
                {aiFeedback ? "Refresh Feedback" : "Get Feedback"}
              </Button>
            </div>
          </div>
          
          {/* Quick Stats / Recovery Metric */}
          <div className="glass-card rounded-xl p-6 flex flex-col justify-center">
            <div className="flex justify-between items-end mb-4">
              <div>
                <span className="font-outfit font-light text-xs text-on-surface-variant uppercase tracking-widest">Recovery Index</span>
                <h4 className="font-outfit font-light text-3xl text-on-surface mt-1">94%</h4>
              </div>
              <Activity className="h-6 w-6 text-primary animate-pulse" />
            </div>
            <div className="w-full h-2 bg-surface-container-high rounded-full overflow-hidden">
              <div className="h-full bg-primary rounded-full progress-glow" style={{ width: '94%' }}></div>
            </div>
          </div>
        </div>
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
