
"use server";

import { z } from "zod";
import { JSDOM } from 'jsdom';
import { Readability } from '@mozilla/readability';
import { highlightKeyDecisionKeywords } from "@/ai/flows/highlight-key-decision-keywords";
import { summarizeNewsArticle } from "@/ai/flows/summarize-news-article";
import { fetchTrendingNews, type NewsArticle } from "@/ai/flows/fetch-trending-news";
import { veracityAnalysis } from "@/ai/flows/veracity-analysis";
import {
  getCachedAnalysis,
  setCachedAnalysis,
  generateCacheKey,
  fetchWithTimeout,
  cleanupExpiredCache
} from "@/lib/cache-utils";

const analysisResultSchema = z.object({
  prediction: z.enum(["Fake", "Real"]),
  confidenceScore: z.number().min(0).max(100),
  summary: z.string(),
  keywords: z.string(),
  reasoning: z.string().optional(),
});

const analysisStateSchema = z.object({
  success: z.boolean(),
  result: analysisResultSchema.nullable(),
  error: z.string().nullable(),
  articleText: z.string().optional(),
});

const socialMediaDomains = [
  'twitter.com',
  'x.com',
  'facebook.com',
  'instagram.com',
  'linkedin.com',
  'reddit.com',
  'tiktok.com',
  'youtube.com',
  't.co', // Twitter's URL shortener
];

// Multiple user agents to try if one fails
const userAgents = [
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:122.0) Gecko/20100101 Firefox/122.0',
];

// Helper function to fetch with retry logic
async function fetchWithRetry(
  url: string,
  maxRetries: number = 2
): Promise<{ html: string; userAgent: string }> {
  let lastError: Error | null = null;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const userAgent = userAgents[attempt % userAgents.length];

    try {
      console.log(`🔄 Attempt ${attempt + 1}/${maxRetries} with User-Agent: ${userAgent.substring(0, 50)}...`);

      const response = await fetchWithTimeout(url, {
        timeout: 30000,
        headers: {
          'User-Agent': userAgent,
          'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,image/apng,*/*;q=0.8',
          'Accept-Language': 'en-US,en;q=0.9',
          'Accept-Encoding': 'gzip, deflate, br',
          'Cache-Control': 'no-cache',
          'Sec-Fetch-Dest': 'document',
          'Sec-Fetch-Mode': 'navigate',
          'Sec-Fetch-Site': 'none',
          'Sec-Fetch-User': '?1',
          'Upgrade-Insecure-Requests': '1',
          'Referer': 'https://www.google.com/',
        }
      });

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error(`The article could not be found (404 Not Found). The article may have been removed or the URL might be incorrect. Please verify the link or try pasting the article text directly.`);
        }
        if (response.status === 403) {
          throw new Error(`Access denied (403 Forbidden). The website is blocking automated access. Please copy and paste the article text directly instead.`);
        }
        if (response.status === 401) {
          throw new Error(`Authentication required (401 Unauthorized). This article requires a login or subscription. Please copy and paste the article text directly instead.`);
        }
        if (response.status >= 400 && response.status < 500) {
          // Client errors - might work with different user agent, so continue retrying
          lastError = new Error(`HTTP ${response.status}: The website may be blocking automated requests.`);
          if (attempt < maxRetries - 1) {
            await new Promise(resolve => setTimeout(resolve, 1000 * (attempt + 1))); // Exponential backoff
            continue;
          }
          throw new Error(`Could not access the article (Error ${response.status}). The website may be blocking automated requests. Try copying and pasting the article text directly.`);
        }
        if (response.status >= 500) {
          throw new Error(`The website is experiencing technical issues (Server Error: ${response.status}). Please try again later or paste the article text directly.`);
        }
        throw new Error(`Failed to fetch article (HTTP ${response.status}). Try copying and pasting the article text directly instead.`);
      }

      const html = await response.text();
      console.log(`✅ Successfully fetched article (${html.length} bytes)`);
      return { html, userAgent };

    } catch (error: any) {
      lastError = error;
      console.error(`❌ Attempt ${attempt + 1} failed:`, error.message);

      // Don't retry on certain errors
      if (error.message.includes('404') ||
        error.message.includes('401') ||
        error.message.includes('403') ||
        error.message.includes('Invalid URL')) {
        throw error;
      }

      // Retry with delay for other errors
      if (attempt < maxRetries - 1) {
        const delay = 1000 * (attempt + 1);
        console.log(`⏳ Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }
  }

  throw lastError || new Error('Failed to fetch article after multiple attempts.');
}


export async function analyzeArticleAction(
  prevState: any,
  formData: FormData
): Promise<z.infer<typeof analysisStateSchema>> {
  try {
    const articleTextFromForm = formData.get("articleText");
    const articleUrl = formData.get("articleUrl");

    let articleText: string | null = null;
    let cacheKey: string | null = null;

    if (articleUrl && typeof articleUrl === "string" && articleUrl.trim() !== '') {
      try {
        // Validate URL format
        const url = new URL(articleUrl);
        const domain = url.hostname.replace(/^www\./, '');

        // Check for social media domains
        if (socialMediaDomains.some(smDomain => domain.includes(smDomain))) {
          return {
            success: false,
            result: null,
            error: "Analysis of social media links is not supported. Please provide a direct link to a news article.",
          };
        }

        // Validate URL protocol
        if (!url.protocol.startsWith('http')) {
          throw new Error('Invalid URL protocol. Please use http:// or https://');
        }

        console.log(`🔍 Analyzing URL: ${articleUrl}`);
        console.log(`📍 Domain: ${domain}`);

        // Generate cache key for this URL
        cacheKey = generateCacheKey(articleUrl);

        // Check cache first (instant result if available)
        const cachedResult = getCachedAnalysis(cacheKey);
        if (cachedResult) {
          console.log('✅ Returning cached result');
          return {
            success: true,
            result: cachedResult.result,
            articleText: cachedResult.articleText,
            error: null,
          };
        }

        // Fetch with retry logic
        const { html, userAgent } = await fetchWithRetry(articleUrl);

        // Parse with Readability
        console.log('📖 Parsing article content...');
        const dom = new JSDOM(html, { url: articleUrl });
        const reader = new Readability(dom.window.document);
        const article = reader.parse();

        // Validate extracted content
        if (!article || !article.textContent || article.textContent.trim().length < 100) {
          // Try to extract text from common article selectors as fallback
          const fallbackSelectors = [
            'article',
            '[role="article"]',
            '.article-content',
            '.post-content',
            '.entry-content',
            'main',
          ];

          let fallbackText = '';
          for (const selector of fallbackSelectors) {
            const element = dom.window.document.querySelector(selector);
            if (element && element.textContent && element.textContent.trim().length > 100) {
              fallbackText = element.textContent.trim();
              console.log(`✅ Extracted content using fallback selector: ${selector}`);
              break;
            }
          }

          if (fallbackText.length < 100) {
            throw new Error(`Unable to extract readable content from this URL. This often happens with:\n• Sites that require JavaScript to display content\n• Paywalled or subscription-only articles\n• Sites with heavy anti-scraping protection\n\nSolution: Please copy the article text and paste it in the "Article Text" tab instead.`);
          }

          articleText = fallbackText;
        } else {
          articleText = article.textContent;
        }

        console.log(`✅ Successfully extracted ${articleText.length} characters of article text`);
        articleText = articleText.trim();
      } catch (error: any) {
        console.error(error);
        if (error.message.includes('Invalid URL')) {
          return {
            success: false,
            result: null,
            error: "The provided URL is invalid. Please check and try again.",
          };
        }
        return {
          success: false,
          result: null,
          error: error.message || "An unknown error occurred while trying to fetch the article from the URL.",
        };
      }
    } else if (articleTextFromForm && typeof articleTextFromForm === "string") {
      articleText = articleTextFromForm;
    }

    if (!articleText || articleText.trim().length < 100) {
      return {
        success: false,
        result: null,
        error: "Article text must be at least 100 characters long to provide an accurate analysis.",
      };
    }

    try {
      // 1. Get veracity first, as other calls depend on it.
      const veracityResult = await veracityAnalysis({ articleText });
      if (!veracityResult) {
        throw new Error("AI analysis failed to generate a veracity result.");
      }

      // 2. Run summary and keyword highlighting in parallel
      const [summaryResult, keywordsResult] = await Promise.all([
        summarizeNewsArticle({ articleText }),
        highlightKeyDecisionKeywords({ text: articleText, prediction: veracityResult.prediction }),
      ]);

      if (!summaryResult.summary || !keywordsResult.keywords) {
        throw new Error("AI analysis failed to generate summary or keywords.");
      }

      const analysisResult = {
        prediction: veracityResult.prediction,
        confidenceScore: veracityResult.confidenceScore,
        summary: summaryResult.summary,
        keywords: keywordsResult.keywords,
        reasoning: veracityResult.reasoning,
      };

      // Cache the result for future requests
      if (cacheKey) {
        setCachedAnalysis(cacheKey, { result: analysisResult, articleText });
      }

      // Periodic cleanup of expired cache (every 10 analyses)
      if (Math.random() < 0.1) {
        cleanupExpiredCache();
      }

      return {
        success: true,
        result: analysisResult,
        articleText,
        error: null,
      };
    } catch (error: any) {
      console.error("Analysis error:", error);

      // Check for specific API errors
      let errorMessage = "An unexpected error occurred during analysis. Please try again.";

      if (error.message) {
        // Quota exceeded error
        if (error.message.includes('Quota exceeded') || error.message.includes('quota')) {
          errorMessage = "⚠️ API Quota Exceeded: You've reached the limit for Gemini API requests. Please wait a minute and try again, or upgrade your API key for higher limits.";
        }
        // Rate limit error
        else if (error.message.includes('rate limit') || error.message.includes('Too many requests')) {
          errorMessage = "⚠️ Rate Limit: Too many requests. Please wait a moment and try again.";
        }
        // Model overload
        else if (error.message.includes('overloaded') || error.message.includes('503')) {
          errorMessage = "⚠️ AI Service Busy: The AI model is currently overloaded. Please try again in a few moments.";
        }
        // Authentication error
        else if (error.message.includes('API key') || error.message.includes('authentication') || error.message.includes('401')) {
          errorMessage = "⚠️ API Key Error: There's an issue with your Gemini API key. Please check your .env file.";
        }
        // Generic AI error with details
        else if (error.message.includes('AI') || error.message.includes('analysis')) {
          errorMessage = `Analysis Error: ${error.message}`;
        }
      }

      return {
        success: false,
        result: null,
        error: errorMessage,
      };
    }
  } catch (error) {
    console.error("Outer error:", error);
    return {
      success: false,
      result: null,
      error: "Failed to process your request. Please try again.",
    };
  }
}


export async function getTrendingNews(category: string): Promise<NewsArticle[]> {
  try {
    const result = await fetchTrendingNews({ category });
    return result.articles;
  } catch (error) {
    console.error("Error fetching trending news:", error);
    return [];
  }
}
