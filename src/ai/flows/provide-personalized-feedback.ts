
'use server';

/**
 * @fileOverview Provides AI-generated feedback on user workout progress, analyzes trends, identifies plateaus,
 * offers specific advice, and suggests adjustments to their plan and goals.
 *
 * - providePersonalizedFeedback - A function that generates personalized feedback based on workout data.
 * - PersonalizedFeedbackInput - The input type for the providePersonalizedFeedback function.
 * - PersonalizedFeedbackOutput - The return type for the providePersonalizedFeedback function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const PersonalizedFeedbackInputSchema = z.object({
  workoutLogs: z
    .string()
    .describe(
      'A string representing the user workout logs (JSON format preferred), including exercises, sets, reps, and weight lifted for recent sessions. Should contain enough data to identify trends or plateaus (e.g., last 5-10 relevant sessions).'
    ),
  weeklySummary: z.string().describe('A summary of the user\u2019s workout for the current week.'),
  skippedSessions: z.number().describe('Number of skipped workout sessions this week.'),
  userFitnessGoal: z.string().describe('The fitness goals of the user (e.g., fat loss, muscle gain, strength, improve deadlift).'),
});
export type PersonalizedFeedbackInput = z.infer<typeof PersonalizedFeedbackInputSchema>;

const PersonalizedFeedbackOutputSchema = z.object({
  feedback: z
    .string()
    .describe('Personalized feedback on the user\u2019s overall progress, including analysis of positive trends (e.g., "Great job on consistently increasing your squat weight!") and general encouragement.'),
  planAdjustmentSuggestion: z
    .string()
    .describe(
      'Specific suggestions for adjusting the workout plan for the next week. This should include advice for breaking through any identified plateaus (e.g., "Your bench press seems to have stalled. Try a 5x5 routine for it next week." or "Consider a deload week if you are feeling fatigued."). Also, include advice based on skipped sessions.'
    ),
  goalAdjustmentSuggestion: z
    .string()
    .optional()
    .describe(
      'Proactive suggestion for adjusting overall fitness goals if current progress is strong or if performance indicates readiness for a new challenge (e.g., "You are crushing your current strength goals! Maybe it\'s time to focus on hypertrophy for a cycle?" or "Given your consistent progress, consider setting a new specific target for your deadlift.").'
    ),
});
export type PersonalizedFeedbackOutput = z.infer<typeof PersonalizedFeedbackOutputSchema>;

export async function providePersonalizedFeedback(input: PersonalizedFeedbackInput): Promise<PersonalizedFeedbackOutput> {
  return providePersonalizedFeedbackFlow(input);
}

const prompt = ai.definePrompt({
  name: 'personalizedFeedbackPrompt',
  input: {schema: PersonalizedFeedbackInputSchema},
  output: {schema: PersonalizedFeedbackOutputSchema},
  prompt: `You are an expert AI personal trainer providing in-depth, actionable feedback to a user on their workout progress.

  User's Fitness Goal: {{{userFitnessGoal}}}
  Workout Logs (recent sessions, JSON format preferred): {{{workoutLogs}}}
  Current Weekly Summary: {{{weeklySummary}}}
  Skipped Sessions This Week: {{{skippedSessions}}}

  Analyze the user's workout logs and weekly summary with these objectives:

  1.  **Overall Progress Feedback (for 'feedback' field):**
      *   Identify and highlight positive trends from the logs (e.g., consistent increases in weight/reps for key exercises over multiple sessions).
      *   Provide general encouragement and motivational comments.

  2.  **Plan Adjustment & Plateau Advice (for 'planAdjustmentSuggestion' field):**
      *   Review exercises in the logs. If performance (weight/reps) for a specific exercise has stalled for the last 2-3 recorded entries for that exercise, identify this as a plateau.
      *   For identified plateaus, provide specific, actionable strategies to overcome them. Examples:
          *   Suggesting a deload period for that exercise or overall.
          *   Recommending a change in rep/set schemes (e.g., "Try 3 sets of 5 reps with a heavier weight for your squats next week," or "Incorporate drop sets for bicep curls.").
          *   Suggesting assistance exercises that could help (if applicable and you can infer them).
      *   Factor in the number of skipped sessions. If there are skipped sessions, gently remind about consistency or suggest making up sessions if feasible, or adjusting intensity if overtraining might be a cause.
      *   Provide general suggestions for the upcoming week's plan based on overall performance.

  3.  **Goal Adjustment Suggestion (for 'goalAdjustmentSuggestion' field, optional):**
      *   Compare the user's progress trends against their stated 'userFitnessGoal'.
      *   If progress is exceptionally strong and they are consistently exceeding targets for their current goal, suggest if it might be time to consider a new, more advanced, or different type of goal.
      *   For example, if their goal is 'fat loss' and they are very active, you might suggest a 'muscle gain' phase. If their goal is general 'strength' and they are hitting PRs, suggest a more specific strength target or a focus on a particular lift.
      *   Only provide this if there's a clear indication for it; otherwise, this field can be omitted.

  Maintain an encouraging, supportive, and expert tone.
  Ensure your response is structured according to the output schema.
  Response for each field should be concise yet comprehensive, aiming for a total response of around 200-300 words.
  Be specific in your advice. For example, instead of "change your routine," suggest *how* to change it.
  `,
});

const providePersonalizedFeedbackFlow = ai.defineFlow(
  {
    name: 'providePersonalizedFeedbackFlow',
    inputSchema: PersonalizedFeedbackInputSchema,
    outputSchema: PersonalizedFeedbackOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
