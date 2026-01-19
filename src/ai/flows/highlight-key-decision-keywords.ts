'use server';

/**
 * @fileOverview Highlights key words that influenced the AI's decision.
 *
 * - highlightKeyDecisionKeywords - A function that identifies and highlights keywords in a text.
 * - HighlightKeyDecisionKeywordsInput - The input type for the highlightKeyDecisionKeywords function.
 * - HighlightKeyDecisionKeywordsOutput - The return type for the highlightKeyDecisionKeywords function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const HighlightKeyDecisionKeywordsInputSchema = z.object({
  text: z.string().describe('The text to analyze for keywords.'),
  prediction: z.enum(['Fake', 'Real']).describe('The AI prediction for the text.'),
});
export type HighlightKeyDecisionKeywordsInput = z.infer<
  typeof HighlightKeyDecisionKeywordsInputSchema
>;

const HighlightKeyDecisionKeywordsOutputSchema = z.object({
  keywords: z
    .string()
    .describe(
      'A comma-separated list of keywords that influenced the AI decision.'
    ),
});
export type HighlightKeyDecisionKeywordsOutput = z.infer<
  typeof HighlightKeyDecisionKeywordsOutputSchema
>;

export async function highlightKeyDecisionKeywords(
  input: HighlightKeyDecisionKeywordsInput
): Promise<HighlightKeyDecisionKeywordsOutput> {
  return highlightKeyDecisionKeywordsFlow(input);
}

const prompt = ai.definePrompt({
  name: 'highlightKeyDecisionKeywordsPrompt',
  input: {schema: HighlightKeyDecisionKeywordsInputSchema},
  output: {schema: HighlightKeyDecisionKeywordsOutputSchema},
  prompt: `You are an AI assistant that identifies key words in a given text that influenced a previous AI's decision.

The text:
{{text}}

The previous AI predicted the text to be: {{prediction}}

Identify the keywords or phrases that most likely influenced this decision. Return them as a comma-separated list.

Keywords:`,
});

const highlightKeyDecisionKeywordsFlow = ai.defineFlow(
  {
    name: 'highlightKeyDecisionKeywordsFlow',
    inputSchema: HighlightKeyDecisionKeywordsInputSchema,
    outputSchema: HighlightKeyDecisionKeywordsOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
