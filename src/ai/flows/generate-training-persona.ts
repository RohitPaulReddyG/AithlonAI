'use server';
/**
 * @fileOverview Generates a training persona based on user onboarding data.
 *
 * - generateTrainingPersona - A function that generates a training persona.
 * - GenerateTrainingPersonaInput - The input type for the generateTrainingPersona function.
 * - GenerateTrainingPersonaOutput - The return type for the generateTrainingPersona function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateTrainingPersonaInputSchema = z.object({
  age: z.number().describe('The age of the user.'),
  gender: z.string().describe('The gender of the user.'),
  weight: z.number().describe('The weight of the user in kilograms.'),
  height: z.number().describe('The height of the user in centimeters.'),
  goals: z.string().describe('The fitness goals of the user (fat loss, muscle gain, strength, etc.).'),
  equipmentAccess: z.string().describe('The equipment available to the user (home/gym).'),
  injuriesOrRestrictions: z.string().describe('Any injuries or restrictions the user has.'),
  pastTrainingExperience: z.string().describe('The past training experience of the user.'),
});
export type GenerateTrainingPersonaInput = z.infer<typeof GenerateTrainingPersonaInputSchema>;

const GenerateTrainingPersonaOutputSchema = z.object({
  persona: z.string().describe('A description of the training persona for the user.'),
});
export type GenerateTrainingPersonaOutput = z.infer<typeof GenerateTrainingPersonaOutputSchema>;

export async function generateTrainingPersona(input: GenerateTrainingPersonaInput): Promise<GenerateTrainingPersonaOutput> {
  return generateTrainingPersonaFlow(input);
}

const prompt = ai.definePrompt({
  name: 'generateTrainingPersonaPrompt',
  input: {schema: GenerateTrainingPersonaInputSchema},
  output: {schema: GenerateTrainingPersonaOutputSchema},
  prompt: `You are an AI fitness trainer. Based on the following information about a user, generate a training persona for them.

Age: {{{age}}}
Gender: {{{gender}}}
Weight: {{{weight}}} kg
Height: {{{height}}} cm
Goals: {{{goals}}}
Equipment Access: {{{equipmentAccess}}}
Injuries or Restrictions: {{{injuriesOrRestrictions}}}
Past Training Experience: {{{pastTrainingExperience}}}

Training Persona:`,
});

const generateTrainingPersonaFlow = ai.defineFlow(
  {
    name: 'generateTrainingPersonaFlow',
    inputSchema: GenerateTrainingPersonaInputSchema,
    outputSchema: GenerateTrainingPersonaOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
