
'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { getTrendingNews } from '@/app/actions';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Newspaper, BrainCircuit, BookOpen, Loader } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const categories = ['All', 'Politics', 'Education', 'Technology', 'Health', 'Sports', 'Weather'];

// This type should match the one derived from NewsArticleSchema in the flow
export interface NewsArticle {
  id: string;
  category: string;
  source: string;
  title: string;
  description: string;
  url: string;
  content: string;
}

const NewsCard = ({ article }: { article: NewsArticle }) => {
    const router = useRouter();

    const handleAnalyze = () => {
        const url = `/?articleUrl=${encodeURIComponent(article.url)}`;
        router.push(url);
    };

    return (
        <Card className="flex flex-col h-full bg-card/50 hover:bg-card/70 transition-colors duration-300">
            <CardHeader>
                <div className="flex justify-between items-center mb-2">
                    <Badge variant="outline">{article.source}</Badge>
                    <Badge variant="secondary">{article.category}</Badge>
                </div>
                <CardTitle>{article.title}</CardTitle>
            </CardHeader>
            <CardContent className="flex-grow">
                <CardDescription>{article.description}</CardDescription>
            </CardContent>
            <CardFooter className="flex justify-between">
                <Button onClick={handleAnalyze} size="sm">
                    <BrainCircuit className="mr-2 h-4 w-4" />
                    Analyze
                </Button>
                <Button variant="ghost" size="sm" asChild>
                    <a href={article.url} target="_blank" rel="noopener noreferrer">
                        <BookOpen className="mr-2 h-4 w-4" />
                        Read More
                    </a>
                </Button>
            </CardFooter>
        </Card>
    );
};

const NewsCardSkeleton = () => (
    <Card className="flex flex-col h-full bg-card/50">
        <CardHeader>
            <div className="flex justify-between items-center mb-2">
                <Skeleton className="h-5 w-24" />
                <Skeleton className="h-5 w-16" />
            </div>
            <Skeleton className="h-6 w-full" />
            <Skeleton className="h-6 w-3/4" />
        </CardHeader>
        <CardContent className="flex-grow">
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full mt-2" />
        </CardContent>
        <CardFooter className="flex justify-between">
            <Skeleton className="h-9 w-28" />
            <Skeleton className="h-9 w-28" />
        </CardFooter>
    </Card>
);


export default function TrendingNewsPage() {
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [articles, setArticles] = useState<NewsArticle[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchNews = async () => {
            setIsLoading(true);
            setError(null);
            try {
                const newsArticles = await getTrendingNews(selectedCategory);
                setArticles(newsArticles);
            } catch (err) {
                setError('Failed to fetch news articles. Please try again later.');
                console.error(err);
            } finally {
                setIsLoading(false);
            }
        };

        fetchNews();
    }, [selectedCategory]);

    return (
        <main className="container mx-auto px-4 py-8 sm:py-16 max-w-7xl">
            <div className="flex flex-col items-center text-center mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
                <h1 className="text-4xl sm:text-6xl font-headline font-bold tracking-tight">
                    Trending News <span className="text-primary">Across Categories</span>
                </h1>
                <p className="mt-6 text-lg text-muted-foreground max-w-3xl">
                    Stay informed with the latest articles from various fields. Select a category to filter the news or click analyze to check its credibility.
                </p>
            </div>

            <Card className="bg-card/5 backdrop-blur-xl border border-border/10 rounded-xl shadow-2xl p-6 animate-in fade-in-50 duration-500 delay-200">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-2xl font-bold">
                        <Newspaper className="h-7 w-7 text-primary" />
                        Trending Articles
                    </CardTitle>
                     <div className="flex flex-wrap gap-2 pt-4">
                        {categories.map((category) => (
                            <Button
                                key={category}
                                variant={selectedCategory === category ? 'default' : 'outline'}
                                onClick={() => setSelectedCategory(category)}
                                disabled={isLoading}
                            >
                                {isLoading && selectedCategory === category ? <Loader className="mr-2 h-4 w-4 animate-spin" /> : null}
                                {category}
                            </Button>
                        ))}
                    </div>
                </CardHeader>

                <CardContent className="space-y-12">
                    {isLoading ? (
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6">
                            {[...Array(4)].map((_, i) => <NewsCardSkeleton key={i} />)}
                        </div>
                    ) : error ? (
                        <div className="text-center text-destructive py-10">
                            <p>{error}</p>
                        </div>
                    ) : articles.length === 0 ? (
                         <div className="text-center text-muted-foreground py-10">
                            <p>No articles found for this category.</p>
                        </div>
                    ) : (
                         <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-2 gap-6 animate-in fade-in-50">
                            {articles.map((article) => (
                                <NewsCard key={article.id} article={article} />
                            ))}
                        </div>
                    )}
                </CardContent>
            </Card>
        </main>
    );
}
