import { config } from 'dotenv';
config();

import '@/ai/flows/summarize-news-article.ts';
import '@/ai/flows/highlight-key-decision-keywords.ts';
import '@/ai/flows/fetch-trending-news.ts';
import '@/ai/flows/veracity-analysis.ts';
