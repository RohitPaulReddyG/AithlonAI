'use server';
/**
 * @fileOverview Provides AI-generated feedback on the user's workout progress.
 *
 * - providePersonalizedFeedback - Main export.
 * - PersonalizedFeedbackInput  - Input type.
 * - PersonalizedFeedbackOutput - Return type.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// ─── Schemas ──────────────────────────────────────────────────────────────────

const PersonalizedFeedbackInputSchema = z.object({
  /**
   * Pre-processed summary of recent workouts — NOT raw JSON.
   * Format: structured text listing exercise name, trend, and sets/reps/weight.
   * Callers should build this from WorkoutLog[] before calling the flow.
   */
  workoutSummary: z
    .string()
    .describe(
      'A structured plain-text summary of the user\'s recent workout data. ' +
      'Include exercise names, sets/reps/weights, and session dates. Keep it under 800 words.'
    ),
  weeklySummary: z
    .string()
    .describe('High-level summary of this week: sessions completed, total volume estimate, skipped sessions.'),
  skippedSessions: z.number().int().min(0).describe('Number of sessions skipped this week.'),
  userFitnessGoal: z.string().describe('Primary fitness goal, e.g. "build muscle" or "lose fat".'),
});
export type PersonalizedFeedbackInput = z.infer<typeof PersonalizedFeedbackInputSchema>;

const PersonalizedFeedbackOutputSchema = z.object({
  feedback: z
    .string()
    .describe(
      'Encouraging, specific feedback on recent training trends and progress. ' +
      'Highlight wins and flag any patterns that need attention. 80–120 words.'
    ),
  planAdjustmentSuggestion: z
    .string()
    .describe(
      'Concrete, actionable adjustments for next week\'s training — break plateaus, manage fatigue, ' +
      'or address skipped sessions. Reference specific exercises where possible. 80–120 words.'
    ),
  goalAdjustmentSuggestion: z
    .string()
    .optional()
    .describe(
      'Only if clearly warranted: suggest evolving or raising the fitness goal. Omit if current goal is still appropriate.'
    ),
});
export type PersonalizedFeedbackOutput = z.infer<typeof PersonalizedFeedbackOutputSchema>;

// ─── Public function ──────────────────────────────────────────────────────────

export async function providePersonalizedFeedback(
  input: PersonalizedFeedbackInput
): Promise<PersonalizedFeedbackOutput> {
  return providePersonalizedFeedbackFlow(input);
}

// ─── Prompt ───────────────────────────────────────────────────────────────────

const feedbackPrompt = ai.definePrompt({
  name: 'personalizedFeedbackPrompt',
  input:  { schema: PersonalizedFeedbackInputSchema },
  output: { schema: PersonalizedFeedbackOutputSchema },
  prompt: `You are an expert AI personal trainer delivering weekly performance feedback.

Primary Goal: {{{userFitnessGoal}}}

Weekly Overview:
{{{weeklySummary}}}
Skipped sessions this week: {{{skippedSessions}}}

Detailed Workout Data:
{{{workoutSummary}}}

Deliver feedback across three dimensions:

1. PROGRESS FEEDBACK — Identify positive trends (e.g. consistent weight increases, good session frequency). Be specific. Acknowledge effort. Flag any concerning patterns.

2. PLAN ADJUSTMENT — Diagnose plateaus (same weight/reps for 2+ sessions on an exercise = plateau). Prescribe specific fixes: rep range changes, deload, technique cues, new variations. If sessions were skipped, address consistency without shame. Provide clear next-week direction.

3. GOAL SUGGESTION (optional) — Only if the user is clearly exceeding their current goal. Suggest an evolution. Omit if goal is still appropriate.

Rules:
- Be specific: name exercises, rep schemes, percentages.
- Tone: expert coach, encouraging but direct.
- Each field: 80–120 words.
- No fluff, no generic pep talks.`,
});

// ─── Flow ─────────────────────────────────────────────────────────────────────

const providePersonalizedFeedbackFlow = ai.defineFlow(
  {
    name: 'providePersonalizedFeedbackFlow',
    inputSchema: PersonalizedFeedbackInputSchema,
    outputSchema: PersonalizedFeedbackOutputSchema,
  },
  async (input) => {
    const { output } = await feedbackPrompt(input);
    if (!output) {
      throw new Error('Personalized feedback generation returned no output.');
    }
    return output;
  }
);
