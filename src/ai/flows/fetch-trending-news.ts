'use server';
/**
 * @fileOverview A trending news fetching agent that uses a real news API.
 *
 * - fetchTrendingNews - A function that fetches trending news articles for a given category.
 * - FetchTrendingNewsInput - The input type for the fetchTrendingNews function.
 * - FetchTrendingNewsOutput - The return type for the fetchTrendingNews function.
 */

import {ai} from '@/ai/genkit';
import {z} from 'genkit';

// This is the internal representation for an article used by the app
const NewsArticleSchema = z.object({
    id: z.string().describe('A unique identifier for the article (the URL is a good choice).'),
    category: z.string().describe('The category of the news article (e.g., Technology).'),
    source: z.string().describe('The source name for the news (e.g., "Tech Today").'),
    title: z.string().describe('The headline for the article.'),
    description: z.string().describe('A brief summary of the article.'),
    url: z.string().url().describe('The URL for the article.'),
    content: z.string().describe('A snippet of content for the article.'),
});
export type NewsArticle = z.infer<typeof NewsArticleSchema>;


const FetchTrendingNewsInputSchema = z.object({
  category: z.string().describe('The category of news to fetch. If "All", fetch a mix of categories.'),
});
export type FetchTrendingNewsInput = z.infer<typeof FetchTrendingNewsInputSchema>;

const FetchTrendingNewsOutputSchema = z.object({
    articles: z.array(NewsArticleSchema),
});
export type FetchTrendingNewsOutput = z.infer<typeof FetchTrendingNewsOutputSchema>;


// This is the shape of the article object from newsapi.org
interface NewsApiArticle {
    source: {
        id: string | null;
        name: string;
    };
    author: string | null;
    title: string;
    description: string | null;
    url: string;
    urlToImage: string | null;
    publishedAt: string;
    content: string | null;
}

export async function fetchTrendingNews(input: FetchTrendingNewsInput): Promise<FetchTrendingNewsOutput> {
  return fetchTrendingNewsFlow(input);
}

const fetchTrendingNewsFlow = ai.defineFlow(
  {
    name: 'fetchTrendingNewsFlow',
    inputSchema: FetchTrendingNewsInputSchema,
    outputSchema: FetchTrendingNewsOutputSchema,
  },
  async (input) => {
    const { category } = input;
    const apiKey = process.env.NEWS_API_KEY;

    if (!apiKey) {
      console.error('NEWS_API_KEY environment variable not set.');
      throw new Error('News API key is not configured. Please add it to your .env file.');
    }

    const country = 'us'; // You can change this to your desired country code
    const pageSize = 5;

    let url = `https://newsapi.org/v2/top-headlines?country=${country}&apiKey=${apiKey}&pageSize=${pageSize}`;
    
    // newsapi.org doesn't have an 'All' category, so we just don't add the category parameter
    // to get top headlines across all categories.
    if (category && category.toLowerCase() !== 'all') {
      url += `&category=${category.toLowerCase()}`;
    }

    try {
        const response = await fetch(url);
        
        if (!response.ok) {
            const errorData = await response.json();
            console.error("News API error:", errorData);
            throw new Error(`Failed to fetch news from News API: ${errorData.message || response.statusText}`);
        }
        
        const data: { articles: NewsApiArticle[] } = await response.json();

        const articles: NewsArticle[] = data.articles.map((article: NewsApiArticle) => ({
            id: article.url, // URL is a good unique ID
            category: category,
            source: article.source.name || 'Unknown Source',
            title: article.title || 'No Title',
            description: article.description || '',
            url: article.url,
            // Provide a fallback if content is missing, as newsapi.org often truncates it.
            content: article.content || article.description || 'No content preview available. Click "Read More" to view the full article.',
        }));

        return { articles };

    } catch (error: any) {
        console.error("Error fetching or processing news data:", error);
        // Rethrow a more user-friendly error
        if (error.message.includes('fetch')) {
             throw new Error('Could not connect to the News API. Please check your network connection.');
        }
        throw error;
    }
  }
);
