'use server';
/**
 * @fileOverview Generates a personalised daily workout plan.
 *
 * - generateDailyWorkoutPlan - Main export.
 * - GenerateDailyWorkoutPlanInput  - Input type.
 * - GenerateDailyWorkoutPlanOutput - Return type.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';
import { generateInspirationalImage } from './generate-inspirational-image';

// ─── Schemas ──────────────────────────────────────────────────────────────────

const GenerateDailyWorkoutPlanInputSchema = z.object({
  age:                    z.number().describe('Age of the user in years.'),
  gender:                 z.string().describe('Gender of the user.'),
  weight:                 z.number().describe('Body weight in kilograms.'),
  height:                 z.number().describe('Height in centimetres.'),
  fitnessGoals:           z.string().describe('Primary fitness goals, e.g. fat loss, muscle gain, endurance.'),
  equipmentAccess:        z.string().describe('Equipment available: "home" or "gym".'),
  injuriesOrRestrictions: z.string().describe('Any injuries or movement restrictions. Use "None" if not applicable.'),
  pastTrainingExperience: z.string().describe('Training experience level: beginner, intermediate, or advanced.'),
});
export type GenerateDailyWorkoutPlanInput = z.infer<typeof GenerateDailyWorkoutPlanInputSchema>;

const ExerciseDetailSchema = z.object({
  name:     z.string().describe('Exercise name.'),
  setsReps: z.string().describe('Prescribed sets and reps, e.g. "4 sets of 6–8 reps" or "AMRAP 10 min".'),
  rest:     z.string().optional().describe('Recommended rest between sets, e.g. "90–120 seconds".'),
});

const GenerateDailyWorkoutPlanOutputSchema = z.object({
  title:       z.string().describe('A concise, motivating title for the session, e.g. "Push Strength – Day 1".'),
  warmUp:      z.string().optional().describe('Warm-up routine with specific exercises and durations.'),
  exercises:   z.array(ExerciseDetailSchema).describe('Main workout exercises — 4–7 movements appropriate for the user.'),
  coolDown:    z.string().optional().describe('Cool-down stretches or mobility work.'),
  notes:       z.string().optional().describe('Coaching cues, technique tips, or session focus notes.'),
  planImageUrl: z.string().optional().describe('URL of an AI-generated image for this workout plan.'),
});
export type GenerateDailyWorkoutPlanOutput = z.infer<typeof GenerateDailyWorkoutPlanOutputSchema>;

// ─── Public function ──────────────────────────────────────────────────────────

export async function generateDailyWorkoutPlan(
  input: GenerateDailyWorkoutPlanInput
): Promise<GenerateDailyWorkoutPlanOutput> {
  return generateDailyWorkoutPlanFlow(input);
}

// ─── Prompt ───────────────────────────────────────────────────────────────────

const planPrompt = ai.definePrompt({
  name: 'generateDailyWorkoutPlanPrompt',
  input:  { schema: GenerateDailyWorkoutPlanInputSchema },
  output: { schema: GenerateDailyWorkoutPlanOutputSchema.omit({ planImageUrl: true }) },
  prompt: `You are an elite personal trainer designing a single daily workout session for a client.

Client Profile:
- Age: {{{age}}} yrs | Gender: {{{gender}}} | Weight: {{{weight}}} kg | Height: {{{height}}} cm
- Goals: {{{fitnessGoals}}}
- Equipment: {{{equipmentAccess}}}
- Experience: {{{pastTrainingExperience}}}
- Restrictions: {{{injuriesOrRestrictions}}}

Rules:
1. Design ONE focused training session (not a weekly plan).
2. Include 4–7 main exercises with specific sets, reps, and rest periods.
3. Adapt all movements for the stated equipment and experience level.
4. Respect any injuries or restrictions — substitute or remove contraindicated movements.
5. Warm-up should be 5–10 minutes; cool-down 5 minutes.
6. Notes should contain 1–2 specific coaching cues or mindset tips.
7. Title should be punchy and specific, e.g. "Upper Body Hypertrophy – Session A".

Output strictly matches the JSON schema. Do not include planImageUrl.`,
});

// ─── Flow ─────────────────────────────────────────────────────────────────────

// Firestore field limit guard: keep data URI strings under 900 KB
const MAX_IMAGE_URL_LENGTH = 900_000;

const generateDailyWorkoutPlanFlow = ai.defineFlow(
  {
    name: 'generateDailyWorkoutPlanFlow',
    inputSchema: GenerateDailyWorkoutPlanInputSchema,
    outputSchema: GenerateDailyWorkoutPlanOutputSchema,
  },
  async (input) => {
    // Run plan text generation and image generation concurrently.
    // If image fails, we still return the plan without an image.
    const [planResult, imageResult] = await Promise.allSettled([
      planPrompt(input),
      generateInspirationalImage({ promptText: input.fitnessGoals }),
    ]);

    if (planResult.status === 'rejected' || !planResult.value.output) {
      throw new Error(
        planResult.status === 'rejected'
          ? `Workout plan generation failed: ${planResult.reason}`
          : 'Workout plan generation returned no output.'
      );
    }

    const planDetails = planResult.value.output;

    let planImageUrl: string | undefined;
    if (imageResult.status === 'fulfilled') {
      const url = imageResult.value.imageUrl;
      if (url && url.length <= MAX_IMAGE_URL_LENGTH) {
        planImageUrl = url;
      } else if (url) {
        console.warn(`Workout plan image too large (${url.length} chars) — skipping storage.`);
      }
    } else {
      console.warn('Inspirational image generation failed gracefully:', imageResult.reason);
    }

    return { ...planDetails, planImageUrl };
  }
);
