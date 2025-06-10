
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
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
import { useToast } from "@/hooks/use-toast";
import { Loader2 } from "lucide-react";

// Helper to transform comma-separated string to string array and trim whitespace
const stringToArray = (value: string | undefined): string[] => {
  if (!value) return [];
  return value.split(',').map(item => item.trim()).filter(item => item.length > 0);
};

const addExerciseFormSchema = z.object({
  name: z.string().min(2, { message: "Exercise name must be at least 2 characters." }).max(100),
  muscleGroups: z.string().optional(), // Will be transformed to array
  equipmentNeeded: z.string().optional(), // Will be transformed to array
  notes: z.string().max(500, { message: "Notes must be 500 characters or less." }).optional(),
  youtubeEmbedId: z.string().max(50, { message: "YouTube ID seems too long." }).optional()
    .refine(val => !val || /^[a-zA-Z0-9_-]{11}$/.test(val), {
      message: "Invalid YouTube Video ID format (should be 11 characters like 'dQw4w9WgXcQ')."
    }),
});

type AddExerciseFormValues = z.infer<typeof addExerciseFormSchema>;

interface AddExerciseFormProps {
  onFormSubmit?: () => void; // Callback to close dialog, for example
}

export function AddExerciseForm({ onFormSubmit }: AddExerciseFormProps) {
  const { addUserExercise, isLoading, setIsLoading } = useAppContext();
  const { toast } = useToast();

  const form = useForm<AddExerciseFormValues>({
    resolver: zodResolver(addExerciseFormSchema),
    defaultValues: {
      name: "",
      muscleGroups: "",
      equipmentNeeded: "",
      notes: "",
      youtubeEmbedId: "",
    },
  });

  async function onSubmit(data: AddExerciseFormValues) {
    setIsLoading(true);
    try {
      const exerciseDataForContext = {
        name: data.name,
        muscleGroups: stringToArray(data.muscleGroups),
        equipmentNeeded: stringToArray(data.equipmentNeeded),
        notes: data.notes,
        youtubeEmbedId: data.youtubeEmbedId,
      };
      await addUserExercise(exerciseDataForContext);
      toast({
        title: "Exercise Added!",
        description: `${data.name} has been added to your custom exercises.`,
      });
      form.reset(); // Reset form after successful submission
      if (onFormSubmit) {
        onFormSubmit(); // Call callback if provided (e.g., to close dialog)
      }
    } catch (error) {
      console.error("Error adding custom exercise:", error);
      toast({
        title: "Error",
        description: "Could not add custom exercise. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6 py-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Exercise Name</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Barbell Back Squat" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="muscleGroups"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Target Muscle Groups</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Quads, Glutes, Hamstrings" {...field} />
              </FormControl>
              <FormDescription>Comma-separated list of muscle groups.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="equipmentNeeded"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Equipment Needed (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., Barbell, Dumbbells, Bench" {...field} />
              </FormControl>
              <FormDescription>Comma-separated list of equipment.</FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="notes"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Notes (Optional)</FormLabel>
              <FormControl>
                <Textarea placeholder="e.g., Focus on depth, keep chest up." {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="youtubeEmbedId"
          render={({ field }) => (
            <FormItem>
              <FormLabel>YouTube Video ID (Optional)</FormLabel>
              <FormControl>
                <Input placeholder="e.g., dQw4w9WgXcQ (the 11 characters from the URL)" {...field} />
              </FormControl>
              <FormDescription>
                Just the 11-character ID from the YouTube video URL (e.g., for youtube.com/watch?v=VIDEO_ID, enter VIDEO_ID).
              </FormDescription>
              <FormMessage />
            </FormItem>
          )}
        />
        <Button type="submit" className="w-full text-lg py-3" disabled={isLoading}>
          {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : "Save Exercise"}
        </Button>
      </form>
    </Form>
  );
}
