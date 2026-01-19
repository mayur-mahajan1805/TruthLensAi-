'use server';
/**
 * @fileOverview An AI agent for analyzing the veracity of a news article.
 *
 * - veracityAnalysis - A function that analyzes news article text and returns a prediction on its authenticity.
 * - VeracityAnalysisInput - The input type for the veracityAnalysis function.
 * - VeracityAnalysisOutput - The return type for the veracityAnalysis function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

const VeracityAnalysisInputSchema = z.object({
  articleText: z.string().describe('The text content of the news article to analyze.'),
});
export type VeracityAnalysisInput = z.infer<typeof VeracityAnalysisInputSchema>;

const VeracityAnalysisOutputSchema = z.object({
  prediction: z.enum(['Fake', 'Real']).describe("The AI's prediction on whether the article is 'Fake' or 'Real' news."),
  confidenceScore: z.number().min(0).max(100).describe('A score from 0-100 representing the confidence in the prediction.'),
  reasoning: z.string().describe('A brief explanation for the prediction, highlighting what influenced the decision.')
});
export type VeracityAnalysisOutput = z.infer<typeof VeracityAnalysisOutputSchema>;

export async function veracityAnalysis(input: VeracityAnalysisInput): Promise<VeracityAnalysisOutput> {
  return veracityAnalysisFlow(input);
}

const prompt = ai.definePrompt({
  name: 'veracityAnalysisPrompt',
  input: {schema: VeracityAnalysisInputSchema},
  output: {schema: VeracityAnalysisOutputSchema},
  prompt: `You are a highly-trained fact-checking AI called "TruthLens". Your purpose is to analyze news articles for veracity and identify potential misinformation.

Analyze the following article text. Based on the content, language, tone, and subject matter, determine if it is likely "Real" or "Fake" news.

Consider the following factors:
- Sensationalist or emotionally charged language.
- Presence of verifiable facts, sources, or data.
- Unsubstantiated claims or conspiracy theories.
- Professionalism and journalistic tone.
- Objectivity vs. strong bias.

After your analysis, provide a "prediction" ('Fake' or 'Real'), a "confidenceScore" (0-100) indicating your certainty, and a brief "reasoning" for your conclusion.

Article Text:
{{{articleText}}}
`,
});

const veracityAnalysisFlow = ai.defineFlow(
  {
    name: 'veracityAnalysisFlow',
    inputSchema: VeracityAnalysisInputSchema,
    outputSchema: VeracityAnalysisOutputSchema,
  },
  async input => {
    const {output} = await prompt(input);
    return output!;
  }
);
