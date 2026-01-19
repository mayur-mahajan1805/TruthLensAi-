
export interface NewsArticle {
  id: string;
  category: 'Politics' | 'Education' | 'Technology' | 'Health' | 'Sports' | 'Weather';
  source: string;
  title: string;
  description: string;
  url: string; 
  content: string; 
}

// This data is no longer used by the application but is kept as a reference.
// The trending news page now fetches dynamic, AI-generated content.
export const trendingNews: NewsArticle[] = [];
