
"use client";

import type { WorkoutLog, LoggedExercise, LoggedSet } from "@/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, Zap, BarChartBig, StickyNote, CheckCircle, XCircle, Search, Sparkles, TrendingUp, Dumbbell, Percent } from "lucide-react";
import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";

interface WorkoutHistoryClientProps {
  workoutLogs: WorkoutLog[];
}

export function WorkoutHistoryClient({ workoutLogs }: WorkoutHistoryClientProps) {
  const [viewMode, setViewMode] = useState<"list" | "insights">("list");
  const [searchQuery, setSearchQuery] = useState("");

  const filteredLogs = useMemo(() => {
    return workoutLogs.filter(log => {
      const dateStr = new Date(log.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' }).toLowerCase();
      const feedbackStr = (log.feedback || "").toLowerCase();
      const exercisesStr = log.completedExercises.map(ex => ex.exerciseName.toLowerCase()).join(" ");
      const query = searchQuery.toLowerCase();
      return dateStr.includes(query) || feedbackStr.includes(query) || exercisesStr.includes(query);
    });
  }, [workoutLogs, searchQuery]);

  // Compute history insights
  const insights = useMemo(() => {
    const totalSessions = workoutLogs.length;
    const completedSessions = workoutLogs.filter(log => !log.skipped).length;
    const skippedSessions = workoutLogs.filter(log => log.skipped).length;
    const completionRate = totalSessions > 0 ? Math.round((completedSessions / totalSessions) * 100) : 0;
    
    let totalVolume = 0;
    let totalCalories = 0;
    let totalDuration = 0;
    const exerciseCounts: Record<string, number> = {};

    workoutLogs.forEach(log => {
      if (log.skipped) return;
      if (log.caloriesBurned) totalCalories += log.caloriesBurned;
      if (log.duration) totalDuration += log.duration;
      
      log.completedExercises.forEach(ex => {
        const name = ex.exerciseName.trim();
        if (name) {
          exerciseCounts[name] = (exerciseCounts[name] || 0) + 1;
        }
        ex.sets.forEach(set => {
          totalVolume += (set.weight || 0) * (set.reps || 0);
        });
      });
    });

    const favoriteExercises = Object.entries(exerciseCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 3)
      .map(entry => entry[0]);

    return {
      totalSessions,
      completedSessions,
      skippedSessions,
      completionRate,
      totalVolume,
      totalCalories,
      totalDuration,
      favoriteExercises
    };
  }, [workoutLogs]);

  if (workoutLogs.length === 0) {
    return (
      <Card className="glass-card border-none text-center py-12">
        <CardContent className="space-y-4">
          <Sparkles className="mx-auto h-12 w-12 text-primary opacity-60 animate-pulse" />
          <CardTitle className="font-outfit font-light text-2xl">No Workouts Logged Yet</CardTitle>
          <p className="text-on-surface-variant text-sm max-w-sm mx-auto leading-relaxed">
            Formulate your training routine, complete some exercises, and start logging to view your visual history.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Switcher & Search Bar */}
      <div className="flex flex-col md:flex-row justify-between items-center gap-4 bg-surface-variant/20 backdrop-blur-xl border border-white/5 p-4 rounded-2xl">
        {/* Toggle list vs insights */}
        <div className="flex bg-surface-container-high rounded-full p-1 border border-white/5">
          <button
            onClick={() => setViewMode("list")}
            className={cn(
              "px-6 py-2 rounded-full font-outfit font-light text-sm transition-all duration-300",
              viewMode === "list"
                ? "bg-primary text-on-primary shadow-lg shadow-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            List View
          </button>
          <button
            onClick={() => setViewMode("insights")}
            className={cn(
              "px-6 py-2 rounded-full font-outfit font-light text-sm transition-all duration-300",
              viewMode === "insights"
                ? "bg-primary text-on-primary shadow-lg shadow-primary/20"
                : "text-on-surface-variant hover:text-on-surface"
            )}
          >
            Insights
          </button>
        </div>

        {/* Real-time search filter */}
        <div className="relative w-full md:w-80 flex items-center">
          <Search className="absolute left-4 h-4 w-4 text-on-surface-variant opacity-60" />
          <input
            type="text"
            placeholder="Search exercises, notes..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-white/5 border border-white/10 rounded-full pl-11 pr-4 py-2 text-sm focus:ring-1 focus:ring-primary focus:border-primary text-on-surface placeholder-on-surface-variant/40"
          />
        </div>
      </div>

      {viewMode === "list" ? (
        <div className="space-y-4">
          {filteredLogs.length === 0 ? (
            <div className="text-center py-12 bg-surface-variant/10 rounded-2xl border border-dashed border-border/30">
              <p className="text-on-surface-variant text-sm">No training sessions matched your search.</p>
            </div>
          ) : (
            <Accordion type="single" collapsible className="w-full space-y-4 border-none">
              {filteredLogs.map((log, index) => (
                <AccordionItem
                  value={`item-${index}`}
                  key={log.id || index}
                  className="border border-white/5 rounded-2xl overflow-hidden glass-card glass-card-hover transition-all duration-300"
                >
                  <AccordionTrigger className="p-6 text-lg font-medium hover:no-underline flex items-center justify-between">
                    <div className="flex flex-col md:flex-row justify-between items-start md:items-center w-full gap-4 pr-4">
                      <div className="flex items-center">
                        <CalendarDays className="mr-3 h-5 w-5 text-primary" />
                        <span className="font-outfit font-light text-on-surface tracking-wide">
                          {new Date(log.date).toLocaleDateString('en-US', { weekday: 'short', year: 'numeric', month: 'long', day: 'numeric' })}
                        </span>
                      </div>
                      
                      {log.skipped ? (
                        <Badge className="bg-destructive/15 text-destructive border border-destructive/20 rounded-full px-3 py-0.5 text-xs font-semibold">
                          Skipped
                        </Badge>
                      ) : (
                        <Badge className="bg-primary/10 text-primary border border-primary/20 rounded-full px-3 py-0.5 text-xs font-semibold">
                          Completed
                        </Badge>
                      )}
                    </div>
                  </AccordionTrigger>
                  
                  <AccordionContent className="p-6 pt-0 space-y-6">
                    {/* Skinned details */}
                    {!log.skipped && log.completedExercises.length > 0 && (
                      <div className="space-y-4 border-t border-white/5 pt-4">
                        <h4 className="font-outfit font-light text-md text-primary tracking-wider uppercase">Exercises Performed</h4>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          {log.completedExercises.map((exercise, exIndex) => (
                            <div key={exIndex} className="p-4 rounded-xl border border-border/30 bg-muted/20 space-y-2">
                              <p className="font-outfit font-light text-lg text-on-surface flex items-center gap-2">
                                <Dumbbell className="h-4 w-4 text-primary" /> {exercise.exerciseName}
                              </p>
                              
                              <ul className="pl-6 space-y-1 text-xs text-on-surface-variant list-disc">
                                {exercise.sets.map((set, setIndex) => (
                                  <li key={setIndex}>
                                    Set {setIndex + 1}: <span className="font-semibold text-on-surface">{set.reps} reps</span> at <span className="font-semibold text-primary">{set.weight} kg</span>
                                  </li>
                                ))}
                              </ul>
                              
                              {exercise.notes && (
                                <p className="text-xs italic text-on-surface-variant/70 bg-black/10 p-2 rounded border border-white/5">
                                  {exercise.notes}
                                </p>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                    
                    {/* Performance metrics indicators */}
                    <div className="grid grid-cols-2 gap-4 text-sm border-t border-border/30 pt-4">
                      {log.duration && (
                        <div className="flex items-center gap-2 bg-muted/20 p-3 rounded-xl border border-border/30">
                          <Clock className="h-4 w-4 text-primary" />
                          <div>
                            <p className="text-[10px] text-on-surface-variant uppercase tracking-widest leading-none">Duration</p>
                            <span className="font-outfit font-light text-md text-on-surface">{log.duration} mins</span>
                          </div>
                        </div>
                      )}
                      {log.caloriesBurned && (
                        <div className="flex items-center gap-2 bg-muted/20 p-3 rounded-xl border border-border/30">
                          <Zap className="h-4 w-4 text-primary animate-pulse" />
                          <div>
                            <p className="text-[10px] text-on-surface-variant uppercase tracking-widest leading-none">Calories</p>
                            <span className="font-outfit font-light text-md text-on-surface">{log.caloriesBurned} kcal</span>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Overall Session feedback quotes */}
                    {log.feedback && (
                      <div className="border-t border-border/30 pt-4">
                        <h4 className="font-outfit font-light text-xs text-primary uppercase tracking-widest flex items-center mb-1">
                          <StickyNote className="mr-2 h-4 w-4" /> Session Feedback
                        </h4>
                        <p className="text-sm text-on-surface-variant whitespace-pre-wrap leading-relaxed border-l-2 border-primary/40 pl-3 py-1 italic bg-muted/20 rounded-r">
                          {log.feedback}
                        </p>
                      </div>
                    )}
                    
                    {log.workoutPlanId && (
                      <p className="text-[10px] text-on-surface-variant opacity-40 text-right">
                        Based on plan recommendation ID: {log.workoutPlanId}
                      </p>
                    )}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </div>
      ) : (
        /* Insights Analytics View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* Completion Rate Panel */}
          <div className="glass-card rounded-2xl p-6 flex flex-col justify-between min-h-[160px]">
            <div className="flex justify-between items-start">
              <div>
                <span className="font-outfit font-light text-xs text-on-surface-variant uppercase tracking-widest">Completeness</span>
                <h4 className="font-outfit font-light text-4xl text-on-surface mt-2">{insights.completionRate}%</h4>
              </div>
              <Percent className="h-6 w-6 text-primary" />
            </div>
            <div className="w-full bg-surface-container-high h-2 rounded-full overflow-hidden mt-4">
              <div className="h-full bg-primary rounded-full progress-glow animate-pulse" style={{ width: `${insights.completionRate}%` }} />
            </div>
            <p className="text-[11px] text-on-surface-variant mt-2">
              Completed {insights.completedSessions} of {insights.totalSessions} scheduled workouts.
            </p>
          </div>

          {/* Volume Tracker */}
          <div className="glass-card rounded-2xl p-6 flex flex-col justify-between min-h-[160px]">
            <div className="flex justify-between items-start">
              <div>
                <span className="font-outfit font-light text-xs text-on-surface-variant uppercase tracking-widest">Total Volume Lifted</span>
                <h4 className="font-outfit font-light text-4xl text-primary mt-2">{insights.totalVolume.toLocaleString()} kg</h4>
              </div>
              <TrendingUp className="h-6 w-6 text-primary" />
            </div>
            <p className="text-xs text-on-surface-variant leading-relaxed mt-4">
              An estimate of cumulative training capacity (sets × weight × reps) recorded dynamically across all logged sessions.
            </p>
          </div>

          {/* Core Target Favorites */}
          <div className="glass-card rounded-2xl p-6 flex flex-col justify-between min-h-[160px]">
            <div className="flex justify-between items-start">
              <div>
                <span className="font-outfit font-light text-xs text-on-surface-variant uppercase tracking-widest">Favorite Exercises</span>
                <div className="mt-3 space-y-1.5">
                  {insights.favoriteExercises.length > 0 ? (
                    insights.favoriteExercises.map((ex, i) => (
                      <div key={i} className="flex items-center gap-2 text-xs font-semibold text-on-surface">
                        <Dumbbell className="h-3 w-3 text-primary" />
                        <span className="truncate max-w-[200px]">{ex}</span>
                      </div>
                    ))
                  ) : (
                    <span className="text-xs text-on-surface-variant">Complete workouts to see targets.</span>
                  )}
                </div>
              </div>
              <BarChartBig className="h-6 w-6 text-primary" />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

