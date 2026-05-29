
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useFieldArray, useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAppContext } from "@/context/AppContext";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import type { WorkoutLog } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { CalendarIcon, Loader2, PlusCircle, Trash2, RotateCcw, Check, Dumbbell, Clock, Flame, BookOpen, AlertCircle } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import { Calendar } from "@/components/ui/calendar";
import { predefinedExercises } from "@/data/exercises";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useEffect, useState, useMemo } from "react";
import { Switch } from "@/components/ui/switch";

const loggedSetSchema = z.object({
  reps: z.coerce.number().min(0, "Min 0 reps").max(100).optional(),
  weight: z.coerce.number().min(0, "Min 0 weight").max(1000).optional(),
});

const loggedExerciseSchema = z.object({
  exerciseName: z.string().min(1, "Exercise name is required"),
  sets: z.array(loggedSetSchema).min(1, "Log at least one set"),
  notes: z.string().optional(),
});

const logWorkoutFormSchema = z.object({
  date: z.date({ required_error: "Workout date is required." }),
  completedExercises: z.array(loggedExerciseSchema).min(1, "Log at least one exercise.").optional(),
  skipped: z.boolean().default(false),
  duration: z.coerce.number().optional(),
  caloriesBurned: z.coerce.number().optional(),
  feedback: z.string().optional(),
}).refine(data => !data.skipped ? data.completedExercises && data.completedExercises.length > 0 : true, {
  message: "Log at least one exercise if the workout was not skipped.",
  path: ["completedExercises"],
});

type LogWorkoutFormValues = z.infer<typeof logWorkoutFormSchema>;

export function LogWorkoutForm() {
  const {
    addWorkoutLog,
    dailyWorkoutPlan,
    isLoading,
    setIsLoading,
    currentUser,
    selectedExercisesForLog, 
    setSelectedExercisesForLog,
    userExercises,
    workoutLogs
  } = useAppContext();
  const router = useRouter();
  const { toast } = useToast();
  const [prefilledPlanId, setPrefilledPlanId] = useState<string | undefined>(undefined);
  const [isInitialized, setIsInitialized] = useState(false);
  const [timeElapsed, setTimeElapsed] = useState(0);

  // Tick timer
  useEffect(() => {
    const timer = setInterval(() => {
      setTimeElapsed(prev => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return [
      hrs > 0 ? String(hrs).padStart(2, '0') : null,
      String(mins).padStart(2, '0'),
      String(secs).padStart(2, '0')
    ].filter(Boolean).join(':');
  };

  const getPreviousExerciseStats = (exerciseName: string, setIndex: number) => {
    if (!exerciseName || !workoutLogs || workoutLogs.length === 0) return "-";
    const matchingLogs = [...workoutLogs]
      .filter(log => !log.skipped)
      .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    
    for (const log of matchingLogs) {
      const matchedExercise = log.completedExercises.find(
        ex => ex.exerciseName.toLowerCase() === exerciseName.toLowerCase()
      );
      if (matchedExercise && matchedExercise.sets[setIndex]) {
        const prevSet = matchedExercise.sets[setIndex];
        return `${prevSet.weight} x ${prevSet.reps}`;
      } else if (matchedExercise && matchedExercise.sets.length > 0) {
        const prevSet = matchedExercise.sets[0];
        return `${prevSet.weight} x ${prevSet.reps}`;
      }
    }
    return "-";
  };

  const allAvailableExercises = useMemo(() => {
    const combined = [
      ...predefinedExercises.map(ex => ({ id: ex.id, name: ex.name, type: 'predefined' })),
      ...userExercises.map(ex => ({ id: ex.id, name: ex.name, type: 'custom' }))
    ];
    return combined.sort((a, b) => {
      if (a.type === 'predefined' && b.type === 'custom') return -1;
      if (a.type === 'custom' && b.type === 'predefined') return 1;
      return a.name.localeCompare(b.name);
    });
  }, [userExercises]);

  const form = useForm<LogWorkoutFormValues>({
    resolver: zodResolver(logWorkoutFormSchema),
    defaultValues: {
      date: new Date(),
      completedExercises: [{ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" }],
      skipped: false,
      duration: undefined,
      caloriesBurned: undefined,
      feedback: "",
    }
  });

  const { fields: exerciseFields, append: appendExercise, remove: removeExercise } = useFieldArray({
    control: form.control,
    name: "completedExercises",
  });

  useEffect(() => {
    if (selectedExercisesForLog && !isInitialized) {
      const { exercises: selection, sourcePlanId: selectionPlanId } = selectedExercisesForLog;
      const currentFormValues = form.getValues();

      if (selection.length > 0) {
        form.reset({
          ...currentFormValues,
          completedExercises: selection.map(ex => ({
            exerciseName: ex.name,
            sets: [{ reps: undefined, weight: undefined }],
            notes: `Guidance: ${ex.setsReps}${ex.rest ? ` (Rest: ${ex.rest})` : ''}`
          })),
          skipped: false,
        });
        setPrefilledPlanId(selectionPlanId);
      } else {
        form.reset({
          ...currentFormValues,
          completedExercises: [{ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" }],
          skipped: false,
        });
        setPrefilledPlanId(undefined);
      }
      setSelectedExercisesForLog(null);
      setIsInitialized(true);
    }
  }, [selectedExercisesForLog, form, setSelectedExercisesForLog, isInitialized]);

  useEffect(() => {
    if (!selectedExercisesForLog && !isInitialized && dailyWorkoutPlan?.exercises?.length) {
      const currentFormValues = form.getValues();
      form.reset({
        ...currentFormValues,
        completedExercises: dailyWorkoutPlan.exercises.map(ex => ({
          exerciseName: ex.name,
          sets: [{ reps: undefined, weight: undefined }],
          notes: `Guidance: ${ex.setsReps}${ex.rest ? ` (Rest: ${ex.rest})` : ''}`
        })),
      });
      setPrefilledPlanId(dailyWorkoutPlan.id);
      setIsInitialized(true);
    } else if (!selectedExercisesForLog && !isInitialized && !dailyWorkoutPlan) {
      const currentFormValues = form.getValues();
      form.reset({
        ...currentFormValues,
        completedExercises: [{ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" }],
      });
      setPrefilledPlanId(undefined);
      setIsInitialized(true);
    }
  }, [dailyWorkoutPlan, selectedExercisesForLog, form, isInitialized]);

  useEffect(() => {
    return () => {
      setIsInitialized(false);
    };
  }, []);

  const handleResetToPlan = () => {
    if (dailyWorkoutPlan?.exercises?.length) {
        const currentFormValues = form.getValues();
        form.reset({
            ...currentFormValues,
            completedExercises: dailyWorkoutPlan.exercises.map(ex => ({
                exerciseName: ex.name,
                sets: [{reps: undefined, weight: undefined}],
                notes: `Guidance: ${ex.setsReps}${ex.rest ? ` (Rest: ${ex.rest})` : ''}`
              })),
            skipped: false, 
        });
        setPrefilledPlanId(dailyWorkoutPlan.id);
        setIsInitialized(true);
        toast({ title: "Form Reset", description: "Exercises reset to today's full plan." });
    } else {
        toast({ title: "No Plan", description: "No daily plan to reset to.", variant: "destructive" });
    }
  };

  async function onSubmit(data: LogWorkoutFormValues) {
    if (!currentUser) {
      toast({ title: "Error", description: "You must be logged in to log workouts.", variant: "destructive" });
      router.push('/login');
      return;
    }
    setIsLoading(true);
    try {
      const newLog: WorkoutLog = {
        date: format(data.date, "yyyy-MM-dd"),
        completedExercises: data.skipped ? [] : (data.completedExercises || []).map(ex => ({
          ...ex,
          sets: ex.sets.map(s => ({
            reps: s.reps ?? 0,
            weight: s.weight ?? 0,
          }))
        })),
        skipped: data.skipped,
        duration: data.duration || Math.round(timeElapsed / 60) || undefined,
        caloriesBurned: data.caloriesBurned,
        feedback: data.feedback,
        workoutPlanId: prefilledPlanId, 
        userId: currentUser.uid,
      };
      await addWorkoutLog(newLog);
      toast({
        title: "Workout Logged!",
        description: "Your session has been successfully recorded.",
      });
      router.push("/dashboard");
    } catch (error) {
      console.error("Logging error:", error);
      toast({
        title: "Error",
        description: "Could not log workout. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto py-6 pb-24 space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 border-b border-white/5 pb-8">
        <div className="flex flex-col gap-2">
          <span className="font-outfit font-light text-xs text-primary uppercase tracking-widest bg-primary/10 px-3 py-1 rounded-full w-fit border border-primary/20">
            Active Session
          </span>
          <h2 className="font-outfit font-light text-4xl text-on-surface">
            {dailyWorkoutPlan?.title && prefilledPlanId === dailyWorkoutPlan.id
              ? dailyWorkoutPlan.title
              : "Log Workout Session"}
          </h2>
          <div className="flex items-center gap-2 text-on-surface-variant text-sm mt-1">
            <Clock className="h-4 w-4 text-primary" />
            <span className="font-mono text-glow text-primary">{formatTime(timeElapsed)}</span>
            <span className="mx-2 opacity-30">|</span>
            <span>{format(form.watch('date') || new Date(), "PPP")}</span>
          </div>
        </div>
        
        <div className="flex items-center gap-4 w-full md:w-auto">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.push("/dashboard")}
            className="flex-1 md:flex-none py-3 border-white/10 hover:bg-white/5 text-on-surface text-sm"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={form.handleSubmit(onSubmit)}
            disabled={isLoading}
            className="flex-1 md:flex-none py-3 px-6 bg-primary-container text-on-primary-container font-semibold hover:bg-primary transition-colors shadow-[0_0_20px_rgba(77,142,255,0.15)] text-sm"
          >
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : "Finish Workout"}
          </Button>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
          
          {/* Quick Config Row (Date picker, Skipped trigger, Reset trigger) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Pick Date */}
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col bg-surface-variant/20 backdrop-blur-xl border border-border/30 rounded-xl p-4 justify-between">
                  <FormLabel className="font-outfit font-light text-sm uppercase tracking-wider text-on-surface-variant">Workout Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-full mt-2 pl-3 text-left font-normal border-white/10 bg-white/5",
                            !field.value && "text-muted-foreground"
                          )}
                        >
                          {field.value ? (
                            format(field.value, "PPP")
                          ) : (
                            <span>Pick a date</span>
                          )}
                          <CalendarIcon className="ml-auto h-4 w-4 opacity-50" />
                        </Button>
                      </FormControl>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0" align="start">
                      <Calendar
                        mode="single"
                        selected={field.value}
                        onSelect={field.onChange}
                        disabled={(date) =>
                          date > new Date() || date < new Date("1900-01-01")
                        }
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                  <FormMessage />
                </FormItem>
              )}
            />

            {/* Skipped Toggle */}
            <FormField
              control={form.control}
              name="skipped"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between bg-surface-variant/20 backdrop-blur-xl border border-border/30 rounded-xl p-4">
                  <div className="space-y-1">
                    <FormLabel className="font-outfit font-light text-sm uppercase tracking-wider text-on-surface-variant">Mark Skipped</FormLabel>
                    <FormDescription className="text-xs text-muted-foreground leading-normal">
                      Toggle if you missed this training session.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      className="data-[state=checked]:bg-primary"
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {/* Reset to plan trigger */}
            <div className="flex flex-col bg-surface-variant/20 backdrop-blur-xl border border-border/30 rounded-xl p-4 justify-between">
              <span className="font-outfit font-light text-sm uppercase tracking-wider text-on-surface-variant">Workout Plan</span>
              <p className="text-xs text-muted-foreground mt-1 leading-normal">
                {prefilledPlanId ? "Prefilled with AI-recommended exercises." : "Logging custom exercises."}
              </p>
              {dailyWorkoutPlan?.id && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleResetToPlan}
                  className="w-full mt-2 border-white/10 hover:bg-white/5"
                >
                  <RotateCcw className="mr-2 h-3.5 w-3.5" /> Reset to Plan
                </Button>
              )}
            </div>
          </div>

          {/* Exercises Loop */}
          {!form.watch('skipped') && (
            <div className="space-y-8">
              {exerciseFields.map((field, exerciseIndex) => (
                <div
                  key={field.id}
                  className="bg-surface-variant/30 backdrop-blur-xl border border-t-white/10 border-l-white/10 border-b-black/50 border-r-black/50 rounded-2xl overflow-hidden relative group transition-all"
                >
                  {/* Exercise Card Header */}
                  <div className="px-6 py-5 border-b border-white/5 flex justify-between items-center bg-surface/40">
                    <div className="flex items-center gap-4 flex-1">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 text-primary">
                        <Dumbbell className="h-5 w-5" />
                      </div>
                      <div className="flex-grow max-w-md">
                        <FormField
                          control={form.control}
                          name={`completedExercises.${exerciseIndex}.exerciseName`}
                          render={({ field: exerciseNameField }) => {
                            const isKnownExercise = allAvailableExercises.some(ex => ex.name === exerciseNameField.value);
                            const selectValue = isKnownExercise ? exerciseNameField.value : "Other";
                            
                            return (
                              <FormItem className="space-y-0">
                                <Select
                                  onValueChange={(selectedValueFromDropdown) => {
                                    if (selectedValueFromDropdown === "Other") {
                                      if (isKnownExercise) exerciseNameField.onChange(""); 
                                    } else {
                                      exerciseNameField.onChange(selectedValueFromDropdown);
                                    }
                                  }}
                                  value={selectValue} 
                                >
                                  <FormControl>
                                    <SelectTrigger className="border-none bg-transparent hover:bg-white/5 p-2 h-10 rounded font-outfit font-light text-xl text-on-surface focus:ring-0 focus:ring-offset-0 focus:outline-none">
                                      <SelectValue placeholder="Select or type exercise" />
                                    </SelectTrigger>
                                  </FormControl>
                                  <SelectContent className="glass-panel text-on-surface border-white/10">
                                    {allAvailableExercises.map(ex => (
                                      <SelectItem key={ex.id} value={ex.name} className="hover:bg-primary-container/20 hover:text-on-surface">
                                        {ex.name} {ex.type === 'custom' ? ' (Custom)' : ''}
                                      </SelectItem>
                                    ))}
                                    <SelectItem value="Other">Other (Type name below)</SelectItem>
                                  </SelectContent>
                                </Select>

                                {(selectValue === "Other" || !isKnownExercise) && (
                                  <FormControl>
                                    <Input
                                      placeholder="Enter custom exercise name"
                                      value={exerciseNameField.value || ""}
                                      onChange={exerciseNameField.onChange}
                                      onBlur={exerciseNameField.onBlur}
                                      name={exerciseNameField.name}
                                      ref={exerciseNameField.ref}
                                      className="mt-2 bg-white/5 border-white/10 text-on-surface text-sm"
                                    />
                                  </FormControl>
                                )}
                                <FormMessage />
                              </FormItem>
                            );
                          }}
                        />
                      </div>
                    </div>

                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => removeExercise(exerciseIndex)} 
                      disabled={exerciseFields.length <= 1}
                      className="text-on-surface-variant hover:text-destructive transition-colors"
                    >
                      <Trash2 className="h-5 w-5" />
                    </Button>
                  </div>

                  {/* Logging Panel */}
                  <div className="p-6">
                    <SetsArray
                      exerciseIndex={exerciseIndex}
                      exerciseName={form.watch(`completedExercises.${exerciseIndex}.exerciseName`)}
                      control={form.control}
                      getPreviousExerciseStats={getPreviousExerciseStats}
                    />

                    {/* Exercise Notes */}
                    <FormField
                      control={form.control}
                      name={`completedExercises.${exerciseIndex}.notes`}
                      render={({ field: notesField }) => (
                        <FormItem className="mt-6 border-t border-border/30 pt-4">
                          <FormLabel className="text-xs uppercase tracking-wider text-on-surface-variant">Exercise Guidance & Notes</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Felt strong, focus on concentric phase..."
                              className="bg-white/5 border-white/10 text-sm focus:border-primary/50"
                              {...notesField}
                              value={notesField.value ?? ''}
                            />
                          </FormControl>
                          <FormDescription className="text-xs text-muted-foreground">Guidance from AI Coach is pre-filled. Add notes on form, intensity, or milestones.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </div>
              ))}

              {/* Add Exercise Trigger (Dashed Floating card) */}
              <div className="flex justify-center mt-8">
                <button
                  type="button"
                  onClick={() => appendExercise({ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" })}
                  className="flex items-center gap-3 px-8 py-5 rounded-2xl border-2 border-dashed border-border/40 text-on-surface-variant hover:border-primary hover:text-primary hover:bg-primary/5 transition-all w-full max-w-md justify-center font-outfit font-light text-lg"
                >
                  <PlusCircle className="h-5 w-5" />
                  Add Exercise
                </button>
              </div>
            </div>
          )}

          {/* Bottom Card: Duration, Calories, Feedback */}
          <div className="bg-surface-variant/30 backdrop-blur-xl border border-white/5 rounded-2xl p-6 space-y-6">
            <h3 className="font-outfit font-light text-2xl text-on-surface flex items-center gap-2">
              <BookOpen className="h-5 w-5 text-primary" /> Session Insights
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                  <FormItem className="bg-muted/20 border border-border/30 p-4 rounded-xl">
                    <FormLabel className="flex items-center gap-2 text-xs uppercase tracking-wider text-on-surface-variant">
                      <Clock className="h-4 w-4 text-primary" /> Duration (minutes, optional)
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder={String(Math.round(timeElapsed / 60) || 60)}
                        className="bg-transparent border-none p-0 focus:ring-0 text-lg text-on-surface font-semibold placeholder-on-surface-variant/30 mt-1"
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="caloriesBurned"
                render={({ field }) => (
                  <FormItem className="bg-muted/20 border border-border/30 p-4 rounded-xl">
                    <FormLabel className="flex items-center gap-2 text-xs uppercase tracking-wider text-on-surface-variant">
                      <Flame className="h-4 w-4 text-primary" /> Calories Burned (estimated, optional)
                    </FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        placeholder="350"
                        className="bg-transparent border-none p-0 focus:ring-0 text-lg text-on-surface font-semibold placeholder-on-surface-variant/30 mt-1"
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="feedback"
              render={({ field }) => (
                <FormItem>
                  <FormLabel className="text-xs uppercase tracking-wider text-on-surface-variant">Overall Session Feedback</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="How did you perform? Any achievements, challenges, or mental readiness levels?"
                      className="bg-white/5 border-white/10 text-sm focus:border-primary/50 min-h-[100px]"
                      {...field}
                      value={field.value ?? ''}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          {/* Submit Action */}
          <Button
            type="submit"
            disabled={isLoading}
            className="w-full text-lg py-6 btn-premium font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30"
          >
            {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : <Check className="mr-2 h-5 w-5" />}
            Log Workout Session
          </Button>

        </form>
      </Form>
    </div>
  );
}

function SetsArray({
  exerciseIndex,
  exerciseName,
  control,
  getPreviousExerciseStats
}: {
  exerciseIndex: number;
  exerciseName: string;
  control: any;
  getPreviousExerciseStats: (name: string, index: number) => string;
}) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `completedExercises.${exerciseIndex}.sets`
  });

  const [completedSets, setCompletedSets] = useState<Record<number, boolean>>({});

  return (
    <div className="space-y-3 mt-4">
      {/* Grid Headers */}
      <div className="grid grid-cols-[1fr_2fr_2fr_2fr_1fr] gap-4 px-2 text-on-surface-variant font-label-sm text-xs uppercase tracking-widest text-center">
        <div className="text-left font-semibold">Set</div>
        <div className="font-semibold">Previous</div>
        <div className="font-semibold">Weight (kg)</div>
        <div className="font-semibold">Reps</div>
        <div></div>
      </div>

      {/* Grid Rows */}
      {fields.map((item, k) => {
        const isCompleted = completedSets[k] || false;
        const previousStats = getPreviousExerciseStats(exerciseName, k);
        
        return (
          <div
            key={item.id}
            className={cn(
              "grid grid-cols-[1fr_2fr_2fr_2fr_1fr] gap-4 items-center px-2 py-2 border rounded-lg transition-all",
              isCompleted 
                ? "bg-primary/10 border-primary/30 shadow-[0_0_10px_rgba(173,198,255,0.05)]" 
                : "bg-surface/30 border-white/5 hover:bg-white/5"
            )}
          >
            {/* Set index */}
            <div className={cn(
              "font-outfit text-md pl-2 transition-colors",
              isCompleted ? "text-primary font-semibold" : "text-on-surface"
            )}>
              {k + 1}
            </div>

            {/* Previous sets performance */}
            <div className="font-sans text-xs text-on-surface-variant text-center opacity-70">
              {previousStats}
            </div>

            {/* Weight Input */}
            <div className="relative">
              <FormField
                control={control}
                name={`completedExercises.${exerciseIndex}.sets.${k}.weight`}
                render={({ field }) => (
                  <FormItem className="space-y-0">
                    <FormControl>
                      <Input
                        type="number"
                        disabled={isCompleted}
                        placeholder="0"
                        className={cn(
                          "w-full bg-surface-bright/30 border-none text-center font-outfit text-md text-on-surface focus:bg-surface-bright focus:outline-none py-1 h-9 rounded transition-all",
                          isCompleted && "opacity-60 cursor-not-allowed bg-transparent text-primary"
                        )}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* Reps Input */}
            <div className="relative">
              <FormField
                control={control}
                name={`completedExercises.${exerciseIndex}.sets.${k}.reps`}
                render={({ field }) => (
                  <FormItem className="space-y-0">
                    <FormControl>
                      <Input
                        type="number"
                        disabled={isCompleted}
                        placeholder="0"
                        className={cn(
                          "w-full bg-surface-bright/30 border-none text-center font-outfit text-md text-on-surface focus:bg-surface-bright focus:outline-none py-1 h-9 rounded transition-all",
                          isCompleted && "opacity-60 cursor-not-allowed bg-transparent text-primary"
                        )}
                        {...field}
                        value={field.value ?? ''}
                      />
                    </FormControl>
                  </FormItem>
                )}
              />
            </div>

            {/* Checklist Check Button */}
            <div className="flex justify-center items-center gap-1.5">
              <button
                type="button"
                onClick={() => setCompletedSets(prev => ({ ...prev, [k]: !isCompleted }))}
                className={cn(
                  "w-8 h-8 rounded flex items-center justify-center transition-all",
                  isCompleted
                    ? "bg-primary text-on-primary shadow-[0_0_12px_rgba(173,198,255,0.4)]"
                    : "border border-white/20 text-on-surface-variant hover:border-primary hover:text-primary bg-surface/50"
                )}
              >
                <Check className="h-4 w-4" />
              </button>
              {fields.length > 1 && (
                <button
                  type="button"
                  onClick={() => remove(k)}
                  className="text-on-surface-variant/40 hover:text-destructive p-1 transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
        );
      })}

      {/* Centered Silver Pill Add Set button */}
      <div className="pt-2 flex justify-center">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => append({ reps: undefined, weight: undefined })}
          className="flex items-center gap-2 px-4 py-2 rounded-full border border-border/40 text-on-surface-variant font-label-md text-sm hover:bg-muted/30 hover:border-primary transition-all bg-muted/20"
        >
          <PlusCircle className="h-4 w-4" /> Add Set
        </Button>
      </div>
    </div>
  );
}

    

    