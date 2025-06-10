
'use server';
/**
 * @fileOverview Generates an inspirational image based on a text prompt.
 *
 * - generateInspirationalImage - A function that generates an image.
 * - GenerateInspirationalImageInput - The input type for the generateInspirationalImage function.
 * - GenerateInspirationalImageOutput - The return type for the generateInspirationalImage function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const GenerateInspirationalImageInputSchema = z.object({
  promptText: z
    .string()
    .describe(
      'The concept or theme for the image, e.g., workout title or fitness goal.'
    ),
});
export type GenerateInspirationalImageInput = z.infer<
  typeof GenerateInspirationalImageInputSchema
>;

const GenerateInspirationalImageOutputSchema = z.object({
  imageUrl: z
    .string()
    .describe('The generated image as a data URI string.'),
});
export type GenerateInspirationalImageOutput = z.infer<
  typeof GenerateInspirationalImageOutputSchema
>;

export async function generateInspirationalImage(
  input: GenerateInspirationalImageInput
): Promise<GenerateInspirationalImageOutput> {
  return generateInspirationalImageFlow(input);
}

const generateInspirationalImageFlow = ai.defineFlow(
  {
    name: 'generateInspirationalImageFlow',
    inputSchema: GenerateInspirationalImageInputSchema,
    outputSchema: GenerateInspirationalImageOutputSchema,
  },
  async input => {
    const {media} = await ai.generate({
      model: 'googleai/gemini-2.0-flash-exp', // IMPORTANT: Use this specific model for image generation
      prompt: `Generate an artistic and highly motivational image related to the fitness concept: "${input.promptText}".
      Focus on abstract representations of energy, strength, achievement, or well-being.
      Avoid showing specific human faces or overly detailed, recognizable gym equipment.
      The style should be inspiring, modern, and visually appealing. Think dynamic lines, vibrant colors, or powerful silhouettes.`,
      config: {
        responseModalities: ['TEXT', 'IMAGE'], // MUST provide both TEXT and IMAGE
        // Optional: Adjust safety settings if needed, though default should be okay for this.
        // safetySettings: [
        //   { category: 'HARM_CATEGORY_DANGEROUS_CONTENT', threshold: 'BLOCK_NONE' },
        // ],
      },
    });

    if (!media || !media.url) {
      throw new Error('Image generation failed or returned no media URL.');
    }

    return {imageUrl: media.url};
  }
);
