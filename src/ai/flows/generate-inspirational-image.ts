'use server';
/**
 * @fileOverview Generates an inspirational image for a workout plan.
 *
 * - generateInspirationalImage - Generates a motivational fitness image.
 * - GenerateInspirationalImageInput  - Input type.
 * - GenerateInspirationalImageOutput - Return type.
 */

import { ai } from '@/ai/genkit';
import { z } from 'genkit';

const GenerateInspirationalImageInputSchema = z.object({
  promptText: z
    .string()
    .describe('The workout concept or title to base the image on, e.g. "Upper Body Strength Day".'),
});
export type GenerateInspirationalImageInput = z.infer<
  typeof GenerateInspirationalImageInputSchema
>;

const GenerateInspirationalImageOutputSchema = z.object({
  imageUrl: z.string().describe('The generated image as a base64 data URI string.'),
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
  async (input) => {
    const { media } = await ai.generate({
      model: 'googleai/gemini-2.0-flash-preview-image-generation',
      prompt: `Create a cinematic, highly motivational fitness photograph representing: "${input.promptText}".
Style: Dark, dramatic lighting. Deep navy and electric blue tones with sharp highlights.
Composition: Dynamic silhouette of an athlete in peak exertion — sprinting, lifting, or in motion.
No text, no logos, no faces. Ultra-sharp detail. Aspect ratio 16:9. Premium sports photography aesthetic.`,
      config: {
        responseModalities: ['TEXT', 'IMAGE'],
      },
    });

    if (!media?.url) {
      throw new Error('Image generation returned no media. The model may not support image output in this region or configuration.');
    }

    return { imageUrl: media.url };
  }
);
