
'use server';
/**
 * @fileOverview Generates a daily workout plan tailored to the user's fitness goals, available equipment, and training history.
 *
 * - generateDailyWorkoutPlan - A function that generates a daily workout plan.
 * - GenerateDailyWorkoutPlanInput - The input type for the generateDailyWorkoutPlan function.
 * - GenerateDailyWorkoutPlanOutput - The return type for the generateDailyWorkoutPlan function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';
import { generateInspirationalImage } from './generate-inspirational-image'; // Import the new flow

const GenerateDailyWorkoutPlanInputSchema = z.object({
  age: z.number().describe('The age of the user.'),
  gender: z.string().describe('The gender of the user.'),
  weight: z.number().describe('The weight of the user in kilograms.'),
  height: z.number().describe('The height of the user in centimeters.'),
  fitnessGoals: z
    .string()
    .describe(
      'The fitness goals of the user (e.g., fat loss, muscle gain, strength).'
    ),
  equipmentAccess: z
    .string()
    .describe('The equipment available to the user (e.g., home, gym).'),
  injuriesOrRestrictions: z
    .string()
    .describe('Any injuries or restrictions the user has.'),
  pastTrainingExperience: z
    .string()
    .describe('The past training experience of the user.'),
});
export type GenerateDailyWorkoutPlanInput = z.infer<
  typeof GenerateDailyWorkoutPlanInputSchema
>;

const ExerciseDetailSchema = z.object({
  name: z.string().describe('Name of the exercise.'),
  setsReps: z.string().describe('Prescribed sets and reps, e.g., "3 sets of 8-12 reps", "AMRAP 10 minutes".'),
  rest: z.string().optional().describe('Recommended rest time between sets, e.g., "60-90 seconds".'),
});

const GenerateDailyWorkoutPlanOutputSchema = z.object({
  title: z.string().describe('A catchy title for the workout plan for the day, e.g., "Full Body Blast - Monday".'),
  warmUp: z.string().optional().describe('Description of the warm-up routine. Include specific exercises and durations if applicable.'),
  exercises: z.array(ExerciseDetailSchema).describe('A list of exercises for the main workout. Each exercise should have a name, sets/reps description, and optional rest time.'),
  coolDown: z.string().optional().describe('Description of the cool-down routine. Include specific exercises and durations if applicable.'),
  notes: z.string().optional().describe('Any additional notes, tips, or focus points for the workout plan.'),
  planImageUrl: z.string().optional().describe('URL of an AI-generated inspirational image for the workout plan.'),
});
export type GenerateDailyWorkoutPlanOutput = z.infer<
  typeof GenerateDailyWorkoutPlanOutputSchema
>;

export async function generateDailyWorkoutPlan(
  input: GenerateDailyWorkoutPlanInput
): Promise<GenerateDailyWorkoutPlanOutput> {
  return generateDailyWorkoutPlanFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateDailyWorkoutPlanPrompt',
  input: {schema: GenerateDailyWorkoutPlanInputSchema},
  output: {schema: GenerateDailyWorkoutPlanOutputSchema.omit({ planImageUrl: true })}, // Exclude planImageUrl from text generation prompt
  prompt: `You are a personal gym trainer designing a daily workout plan for your client.
  Based on the user's details, create a comprehensive workout plan.
  The plan should include a title, a warm-up routine, a list of main exercises (each with name, sets/reps, and rest period), a cool-down routine, and any relevant notes.
  Ensure the exercises, sets, reps, and rest times are specific and appropriate for the user.

  User Details:
  - Age: {{{age}}}
  - Gender: {{{gender}}}
  - Weight: {{{weight}}} kg
  - Height: {{{height}}} cm
  - Fitness goals: {{{fitnessGoals}}}
  - Equipment access: {{{equipmentAccess}}}
  - Injuries or restrictions: {{{injuriesOrRestrictions}}}
  - Past training experience: {{{pastTrainingExperience}}}

  Please provide the output in the structured format defined by the output schema.
  Do NOT include 'planImageUrl' in your textual response.
  `,
});

const MAX_IMAGE_URL_LENGTH = 1000000; // Firestore field size limit is 1MiB (1,048,576 bytes). Keep data URI string length below this.

const generateDailyWorkoutPlanFlow = ai.defineFlow(
  {
    name: 'generateDailyWorkoutPlanFlow',
    inputSchema: GenerateDailyWorkoutPlanInputSchema,
    outputSchema: GenerateDailyWorkoutPlanOutputSchema,
  },
  async input => {
    // Generate the textual workout plan details
    const {output: planDetails} = await prompt(input);
    if (!planDetails) {
        throw new Error("Failed to generate workout plan details.");
    }

    let planImageUrl: string | undefined = undefined;
    try {
      // Generate the inspirational image
      const imagePromptText = planDetails.title || input.fitnessGoals;
      const imageResult = await generateInspirationalImage({ promptText: imagePromptText });
      planImageUrl = imageResult.imageUrl;

      // Check if the generated image URL (data URI) is too long
      if (planImageUrl && planImageUrl.length > MAX_IMAGE_URL_LENGTH) {
        console.warn(
          `Generated image for workout plan "${imagePromptText}" was too large (${planImageUrl.length} characters) to store. Skipping image.`
        );
        planImageUrl = undefined; // Do not store if too large
      }

    } catch (imgError) {
      console.error("Failed to generate inspirational image for workout plan:", imgError);
      // Gracefully continue without an image if generation fails
    }

    return {
      ...planDetails,
      planImageUrl: planImageUrl, // Add the image URL (or undefined if failed or too large)
    };
  }
);
