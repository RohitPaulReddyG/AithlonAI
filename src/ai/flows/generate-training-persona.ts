'use server';
/**
 * @fileOverview Generates a personalised AI training persona from onboarding data.
 *
 * - generateTrainingPersona - Main export.
 * - GenerateTrainingPersonaInput  - Input type.
 * - GenerateTrainingPersonaOutput - Return type.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

// ─── Schemas ──────────────────────────────────────────────────────────────────

const GenerateTrainingPersonaInputSchema = z.object({
  age:                    z.number().describe('Age of the user in years.'),
  gender:                 z.string().describe('Gender of the user.'),
  weight:                 z.number().describe('Body weight in kilograms.'),
  height:                 z.number().describe('Height in centimetres.'),
  goals:                  z.string().describe('Stated fitness goals, e.g. muscle gain, fat loss, endurance.'),
  equipmentAccess:        z.string().describe('Equipment access level: "home" or "gym".'),
  injuriesOrRestrictions: z.string().describe('Known injuries or movement restrictions. "None" if not applicable.'),
  pastTrainingExperience: z.string().describe('Training experience: beginner, intermediate, or advanced.'),
});
export type GenerateTrainingPersonaInput = z.infer<typeof GenerateTrainingPersonaInputSchema>;

const GenerateTrainingPersonaOutputSchema = z.object({
  persona: z
    .string()
    .describe(
      'A 2–3 sentence training persona describing the athlete archetype, primary drive, and key coaching philosophy. ' +
      'Example format: "The Resilient Builder — [Name] trains with disciplined intensity, prioritising progressive overload and structural balance. ' +
      'Their workouts centre on compound movements 4–5 days a week, with a strong emphasis on recovery."'
    ),
});
export type GenerateTrainingPersonaOutput = z.infer<typeof GenerateTrainingPersonaOutputSchema>;

// ─── Public function ──────────────────────────────────────────────────────────

export async function generateTrainingPersona(
  input: GenerateTrainingPersonaInput
): Promise<GenerateTrainingPersonaOutput> {
  return generateTrainingPersonaFlow(input);
}

// ─── Prompt ───────────────────────────────────────────────────────────────────

const personaPrompt = ai.definePrompt({
  name: 'generateTrainingPersonaPrompt',
  input:  { schema: GenerateTrainingPersonaInputSchema },
  output: { schema: GenerateTrainingPersonaOutputSchema },
  prompt: `You are a world-class strength and conditioning coach creating a personalised athlete profile.

Athlete Data:
- Age: {{{age}}} | Gender: {{{gender}}} | Weight: {{{weight}}} kg | Height: {{{height}}} cm
- Goals: {{{goals}}}
- Equipment: {{{equipmentAccess}}}
- Experience: {{{pastTrainingExperience}}}
- Restrictions: {{{injuriesOrRestrictions}}}

Write a training persona in EXACTLY this format:
1. Start with an archetype label in bold, e.g. "The Power Builder" or "The Endurance Architect".
2. Follow with 2 sentences: one describing their training style and schedule, one describing their coaching philosophy or key focus area.
3. Total length: 40–70 words.
4. Tone: inspiring, specific, professional.
5. Do NOT include the user's name or generic phrases like "fitness enthusiast".

Output only the persona text — no preamble, no JSON wrapper.`,
});

// ─── Flow ─────────────────────────────────────────────────────────────────────

const generateTrainingPersonaFlow = ai.defineFlow(
  {
    name: 'generateTrainingPersonaFlow',
    inputSchema: GenerateTrainingPersonaInputSchema,
    outputSchema: GenerateTrainingPersonaOutputSchema,
  },
  async (input) => {
    const { output } = await personaPrompt(input);
    if (!output) {
      throw new Error('Training persona generation returned no output.');
    }
    return output;
  }
);
