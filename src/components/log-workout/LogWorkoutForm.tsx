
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
import { CalendarIcon, Loader2, PlusCircle, Trash2, RotateCcw } from "lucide-react";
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
    userExercises
  } = useAppContext();
  const router = useRouter();
  const { toast } = useToast();
  const [prefilledPlanId, setPrefilledPlanId] = useState<string | undefined>(undefined);
  const [isInitialized, setIsInitialized] = useState(false);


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
    // This effect runs ONCE on mount or if selectedExercisesForLog changes from null to a value.
    // It's the primary initializer based on dashboard interaction.
    if (selectedExercisesForLog && !isInitialized) {
      const { exercises: selection, sourcePlanId: selectionPlanId } = selectedExercisesForLog;

      const currentFormValues = form.getValues();

      if (selection.length > 0) {
        form.reset({
          ...currentFormValues, // Preserve date, duration, calories, feedback, skipped
          completedExercises: selection.map(ex => ({
            exerciseName: ex.name,
            sets: [{ reps: undefined, weight: undefined }],
            notes: `Guidance: ${ex.setsReps}${ex.rest ? ` (Rest: ${ex.rest})` : ''}`
          })),
          skipped: false, // If exercises are selected, it's not skipped
        });
        setPrefilledPlanId(selectionPlanId);
      } else { // User clicked "Log This Workout" from dashboard but selected NO exercises
        form.reset({
          ...currentFormValues,
          completedExercises: [{ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" }],
          skipped: false, 
        });
        setPrefilledPlanId(undefined);
      }
      setSelectedExercisesForLog(null); // Consume the selection immediately
      setIsInitialized(true); // Mark as initialized by dashboard selection
    }
  }, [selectedExercisesForLog, form, setSelectedExercisesForLog, isInitialized]);

  useEffect(() => {
    // This effect handles initialization if NO dashboard selection was made/processed,
    // or if dailyWorkoutPlan changes AND the form wasn't already set by a dashboard selection.
    if (!selectedExercisesForLog && !isInitialized && dailyWorkoutPlan?.exercises?.length) {
      const currentFormValues = form.getValues();
      form.reset({
        ...currentFormValues,
        completedExercises: dailyWorkoutPlan.exercises.map(ex => ({
          exerciseName: ex.name,
          sets: [{ reps: undefined, weight: undefined }],
          notes: `Guidance: ${ex.setsReps}${ex.rest ? ` (Rest: ${ex.rest})` : ''}`
        })),
        // Do not override skipped if user has already interacted with it
        // skipped: currentFormValues.skipped !== undefined ? currentFormValues.skipped : false, 
      });
      setPrefilledPlanId(dailyWorkoutPlan.id);
      setIsInitialized(true); // Mark as initialized by daily plan
    } else if (!selectedExercisesForLog && !isInitialized && !dailyWorkoutPlan) {
      // Default case: no dashboard selection, no daily plan, not yet initialized
      const currentFormValues = form.getValues();
      form.reset({
        ...currentFormValues,
        completedExercises: [{ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" }],
        // skipped: currentFormValues.skipped !== undefined ? currentFormValues.skipped : false,
      });
      setPrefilledPlanId(undefined);
      setIsInitialized(true); // Mark as initialized by default
    }
  }, [dailyWorkoutPlan, selectedExercisesForLog, form, isInitialized]);

  // When component unmounts, reset isInitialized
  // This allows re-initialization if user navigates back to this page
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
        setIsInitialized(true); // Form is now initialized by this explicit action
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
        duration: data.duration,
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
    <Card className="w-full max-w-3xl mx-auto shadow-xl">
      <CardHeader>
        <div className="flex justify-between items-center">
            <div>
                <CardTitle className="text-2xl">Log Your Workout</CardTitle>
                <CardDescription>
                {dailyWorkoutPlan?.title && prefilledPlanId === dailyWorkoutPlan.id
                    ? `Based on: ${dailyWorkoutPlan.title}`
                    : prefilledPlanId 
                    ? `Logging selected exercises from a plan.`
                    : "Record the details of your training session."}
                </CardDescription>
            </div>
            {dailyWorkoutPlan?.id && (
                <Button type="button" variant="outline" size="sm" onClick={handleResetToPlan}>
                    <RotateCcw className="mr-2 h-4 w-4" /> Reset to Full Plan
                </Button>
            )}
        </div>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <FormField
              control={form.control}
              name="date"
              render={({ field }) => (
                <FormItem className="flex flex-col">
                  <FormLabel>Date</FormLabel>
                  <Popover>
                    <PopoverTrigger asChild>
                      <FormControl>
                        <Button
                          variant={"outline"}
                          className={cn(
                            "w-[240px] pl-3 text-left font-normal",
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
            
            <FormField
              control={form.control}
              name="skipped"
              render={({ field }) => (
                <FormItem className="flex flex-row items-center justify-between rounded-lg border p-3 shadow-sm bg-secondary/10">
                  <div className="space-y-0.5">
                    <FormLabel>Mark as Skipped</FormLabel>
                    <FormDescription>
                      Select this if you did not complete this planned workout or any exercises.
                    </FormDescription>
                  </div>
                  <FormControl>
                    <Switch
                      checked={field.value}
                      onCheckedChange={(checked) => {
                        field.onChange(checked);
                        // if (!checked && (!form.getValues('completedExercises') || form.getValues('completedExercises')?.length === 0)) {
                        //    replaceExercises([{ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" }]);
                        // }
                      }}
                    />
                  </FormControl>
                </FormItem>
              )}
            />

            {!form.watch('skipped') && exerciseFields.map((field, exerciseIndex) => (
              <Card key={field.id} className="p-4 border bg-secondary/10 shadow-sm">
                <div className="flex justify-between items-center mb-2">
                  <h3 className="text-lg font-semibold text-primary">Exercise #{exerciseIndex + 1}</h3>
                  <Button type="button" variant="ghost" size="sm" onClick={() => removeExercise(exerciseIndex)} 
                          disabled={exerciseFields.length <= 1 && !form.watch('skipped')}>
                    <Trash2 className="h-4 w-4 text-destructive" />
                  </Button>
                </div>
                <FormField
                  control={form.control}
                  name={`completedExercises.${exerciseIndex}.exerciseName`}
                  render={({ field: exerciseNameField }) => {
                    const isKnownExercise = allAvailableExercises.some(ex => ex.name === exerciseNameField.value);
                    // If the current value is known, use it for the Select. Otherwise, Select shows "Other".
                    const selectValue = isKnownExercise ? exerciseNameField.value : "Other";
                    
                    return (
                      <FormItem className="mb-2">
                        <FormLabel>Exercise Name</FormLabel>
                        <Select
                          onValueChange={(selectedValueFromDropdown) => {
                            if (selectedValueFromDropdown === "Other") {
                               // If user explicitly selects "Other", clear the field to force typing.
                               // If it was already an unknown name, it will remain.
                               // Keep current name if it's unknown, unless they select "Other" to clear it.
                               if (isKnownExercise) exerciseNameField.onChange(""); 
                            } else {
                              exerciseNameField.onChange(selectedValueFromDropdown);
                            }
                          }}
                          value={selectValue} 
                        >
                          <FormControl>
                            <SelectTrigger>
                              <SelectValue placeholder="Select or type exercise" />
                            </SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            {allAvailableExercises.map(ex => (
                              <SelectItem key={ex.id} value={ex.name}>
                                {ex.name} {ex.type === 'custom' ? ' (Custom)' : ''}
                              </SelectItem>
                            ))}
                            <SelectItem value="Other">Other (Type name below)</SelectItem>
                          </SelectContent>
                        </Select>

                        {/* Show input if current value is not a known exercise OR if "Other" was explicitly selected */}
                        {(selectValue === "Other" || !isKnownExercise) && (
                          <FormControl>
                            <Input
                              placeholder="Enter custom exercise name"
                              value={exerciseNameField.value || ""} // Ensure value is not undefined
                              onChange={exerciseNameField.onChange}
                              onBlur={exerciseNameField.onBlur}
                              name={exerciseNameField.name}
                              ref={exerciseNameField.ref}
                              className="mt-2"
                            />
                          </FormControl>
                        )}
                        <FormMessage />
                      </FormItem>
                    );
                  }}
                />
                <SetsArray exerciseIndex={exerciseIndex} control={form.control} />
                <FormField
                  control={form.control}
                  name={`completedExercises.${exerciseIndex}.notes`}
                  render={({ field: notesField }) => (
                    <FormItem className="mt-2">
                      <FormLabel>Exercise Notes (Optional)</FormLabel>
                      <FormControl>
                        <Textarea placeholder="e.g., Guidance: 3 sets of 10 reps. Actual: felt strong, form check" {...notesField} value={notesField.value ?? ''} />
                      </FormControl>
                       <FormDescription>Guidance from plan (if any) is pre-filled. Add your own observations.</FormDescription>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </Card>
            ))}
            
            {!form.watch('skipped') && (
                <Button type="button" variant="outline" onClick={() => appendExercise({ exerciseName: "", sets: [{ reps: undefined, weight: undefined }], notes: "" })}>
                <PlusCircle className="mr-2 h-4 w-4" /> Add Exercise
                </Button>
            )}


            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <FormField
                control={form.control}
                name="duration"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Duration (minutes, optional)</FormLabel>
                    <FormControl>
                        <Input type="number" placeholder="e.g., 60" {...field} value={field.value ?? ''} />
                    </FormControl>
                    <FormMessage />
                    </FormItem>
                )}
                />
                <FormField
                control={form.control}
                name="caloriesBurned"
                render={({ field }) => (
                    <FormItem>
                    <FormLabel>Calories Burned (estimated, optional)</FormLabel>
                    <FormControl>
                        <Input type="number" placeholder="e.g., 300" {...field} value={field.value ?? ''} />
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
                  <FormLabel>Overall Session Feedback (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="How did the session feel? Any notable achievements or challenges?" {...field} value={field.value ?? ''}/>
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <Button type="submit" className="w-full text-lg py-6" disabled={isLoading || !currentUser}>
              {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              Log Workout Session
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}

function SetsArray({ exerciseIndex, control }: { exerciseIndex: number, control: any }) {
  const { fields, append, remove } = useFieldArray({
    control,
    name: `completedExercises.${exerciseIndex}.sets`
  });

  return (
    <div className="space-y-3 mt-3">
      <FormLabel>Sets</FormLabel>
      {fields.map((item, k) => (
        <div key={item.id} className="flex items-end gap-2 p-3 border rounded-md bg-background/70">
          <FormField
            control={control}
            name={`completedExercises.${exerciseIndex}.sets.${k}.reps`}
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="text-xs">Reps</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="Reps" {...field} value={field.value ?? ''}/>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <FormField
            control={control}
            name={`completedExercises.${exerciseIndex}.sets.${k}.weight`}
            render={({ field }) => (
              <FormItem className="flex-1">
                <FormLabel className="text-xs">Weight (kg)</FormLabel>
                <FormControl>
                  <Input type="number" placeholder="Weight" {...field} value={field.value ?? ''}/>
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
          <Button type="button" variant="ghost" size="icon" onClick={() => remove(k)} disabled={fields.length <=1}>
            <Trash2 className="h-4 w-4 text-destructive" />
          </Button>
        </div>
      ))}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => append({ reps: undefined, weight: undefined })}
      >
        <PlusCircle className="mr-2 h-4 w-4" /> Add Set
      </Button>
    </div>
  );
}
    

    