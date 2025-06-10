
"use client";

import type { WorkoutLog, LoggedExercise, LoggedSet } from "@/types";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { CalendarDays, Clock, Zap, BarChartBig, StickyNote, CheckCircle, XCircle } from "lucide-react";

interface WorkoutHistoryClientProps {
  workoutLogs: WorkoutLog[];
}

export function WorkoutHistoryClient({ workoutLogs }: WorkoutHistoryClientProps) {
  if (workoutLogs.length === 0) {
    return (
      <Card className="shadow-lg">
        <CardHeader>
          <CardTitle>No Workouts Logged Yet</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground">Start logging your workouts to see your history here!</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-8">
      <Card className="shadow-md">
        <CardHeader>
            <CardTitle className="flex items-center text-xl">
                <BarChartBig className="mr-3 h-6 w-6 text-primary" />
                Quick Stats
            </CardTitle>
        </CardHeader>
        <CardContent>
            <p className="text-lg">Total Workouts Logged: <span className="font-semibold text-primary">{workoutLogs.length}</span></p>
             <p className="text-sm text-muted-foreground">
                Showing the last {workoutLogs.length} logged sessions.
            </p>
        </CardContent>
      </Card>

      <Accordion type="single" collapsible className="w-full space-y-4">
        {workoutLogs.map((log, index) => (
          <AccordionItem value={`item-${index}`} key={log.id || index} className="border rounded-lg shadow-md bg-card hover:shadow-lg transition-shadow">
            <AccordionTrigger className="p-6 text-lg font-medium hover:no-underline">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center w-full gap-2">
                <div className="flex items-center">
                    <CalendarDays className="mr-3 h-6 w-6 text-primary" />
                    <span>{new Date(log.date).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}</span>
                </div>
                {log.skipped ? (
                  <Badge variant="destructive" className="flex items-center gap-1 text-sm ml-0 md:ml-auto">
                    <XCircle className="h-4 w-4" /> Skipped
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="flex items-center gap-1 text-sm ml-0 md:ml-auto">
                    <CheckCircle className="h-4 w-4 text-green-600" /> Completed
                  </Badge>
                )}
              </div>
            </AccordionTrigger>
            <AccordionContent className="p-6 pt-0 space-y-4">
              {!log.skipped && log.completedExercises.length > 0 && (
                <div className="space-y-3">
                  <h4 className="font-semibold text-md text-primary">Exercises Performed:</h4>
                  <ul className="space-y-3 list-inside">
                    {log.completedExercises.map((exercise, exIndex) => (
                      <li key={exIndex} className="p-3 border rounded-md bg-secondary/20">
                        <p className="font-semibold text-md">{exercise.exerciseName}</p>
                        <ul className="pl-4 mt-1 text-sm text-muted-foreground">
                          {exercise.sets.map((set, setIndex) => (
                            <li key={setIndex}>
                              Set {setIndex + 1}: {set.reps} reps at {set.weight} kg
                            </li>
                          ))}
                        </ul>
                        {exercise.notes && (
                          <p className="mt-1 text-xs italic text-muted-foreground">Notes: {exercise.notes}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                {log.duration && (
                    <div className="flex items-center">
                        <Clock className="mr-2 h-4 w-4 text-muted-foreground" /> 
                        <span className="font-medium">Duration:</span>&nbsp;{log.duration} minutes
                    </div>
                )}
                {log.caloriesBurned && (
                    <div className="flex items-center">
                        <Zap className="mr-2 h-4 w-4 text-muted-foreground" /> 
                        <span className="font-medium">Calories Burned:</span>&nbsp;{log.caloriesBurned}
                    </div>
                )}
              </div>

              {log.feedback && (
                <div>
                  <h4 className="font-semibold text-md text-primary flex items-center"><StickyNote className="mr-2 h-5 w-5" />Session Feedback:</h4>
                  <p className="text-sm text-muted-foreground whitespace-pre-wrap">{log.feedback}</p>
                </div>
              )}
              {log.workoutPlanId && (
                <p className="text-xs text-muted-foreground">Based on plan ID: {log.workoutPlanId}</p>
              )}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}

