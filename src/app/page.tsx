
"use client";

import { useFormStatus } from "react-dom";
import { useEffect, useRef, useActionState, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { analyzeArticleAction } from "@/app/actions";
import { useToast } from "@/hooks/use-toast";
import { dataSyncEmitter } from "@/lib/data-sync";
import {
  useFirebase,
  addDocumentNonBlocking,
  initiateAnonymousSignIn,
  useUser,
} from "@/firebase";
import { collection, serverTimestamp } from "firebase/firestore";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { HighlightedText } from "@/components/highlighted-text";
import { Bot, Newspaper, Search, Sparkles, Link2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

const analysisResultSchema = z.object({
  prediction: z.enum(["Fake", "Real"]),
  confidenceScore: z.number().min(0).max(100),
  summary: z.string(),
  keywords: z.string(),
});

export type FormattedAnalysisResult = z.infer<typeof analysisResultSchema>;


function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" className="w-full sm:w-auto" disabled={pending} suppressHydrationWarning>
      {pending ? (
        <>
          <svg className="animate-spin -ml-1 mr-3 h-5 w-5 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
          </svg>
          <span className="animate-pulse">Analyzing... This may take up to 30 seconds</span>
        </>
      ) : (
        <>
          <Sparkles className="mr-2 h-4 w-4" />
          Analyze Article
        </>
      )}
    </Button>
  );
}

function ResultsSection({ result, originalText }: { result: FormattedAnalysisResult; originalText: string }) {
  return (
    <Card className="animate-in fade-in duration-500">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Search />
          Analysis Results
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <h3 className="text-lg font-semibold">Prediction</h3>
            <Badge
              variant={result.prediction === "Real" ? "default" : "destructive"}
              className={`text-lg px-4 py-1 ${result.prediction === "Real" ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''}`}
            >
              {result.prediction}
            </Badge>
          </div>
          <div className="space-y-2">
            <div className="flex justify-between items-baseline">
              <Label htmlFor="confidence">Confidence Score</Label>
              <span className="text-sm font-medium text-primary">{result.confidenceScore}%</span>
            </div>
            <Progress id="confidence" value={result.confidenceScore} className="w-full h-2" />
          </div>
        </div>
        <Separator />
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2"><Bot /> AI Summary</h3>
          <p className="text-muted-foreground leading-relaxed">{result.summary}</p>
        </div>
        <Separator />
        <div className="space-y-4">
          <h3 className="text-lg font-semibold flex items-center gap-2"><Newspaper /> Keyword Analysis</h3>
          <Card className="bg-background/50 p-4 max-h-72 overflow-y-auto">
            <HighlightedText text={originalText} keywords={result.keywords} />
          </Card>
        </div>
      </CardContent>
    </Card>
  );
}


function Home() {
  const initialState = { success: false, result: null, error: null, articleText: "" };
  const [state, formAction] = useActionState(analyzeArticleAction, initialState);
  const { toast } = useToast();
  const resultsRef = useRef<HTMLDivElement>(null);
  const { firestore, auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const analysisTriggered = useRef(false);

  const searchParams = useSearchParams();
  const articleTextFromQuery = searchParams.get('articleText');
  const articleUrlFromQuery = searchParams.get('articleUrl');

  const [activeTab, setActiveTab] = useState(articleTextFromQuery ? 'text' : 'url');
  const [textAreaValue, setTextAreaValue] = useState(articleTextFromQuery || '');
  const [urlValue, setUrlValue] = useState(articleUrlFromQuery || '');

  const textFormRef = useRef<HTMLFormElement>(null);
  const urlFormRef = useRef<HTMLFormElement>(null);


  useEffect(() => {
    if (analysisTriggered.current) return;
    if (!articleTextFromQuery && !articleUrlFromQuery) return;

    try {
      const formElement = document.getElementById('analysis-form');
      if (articleTextFromQuery) {
        analysisTriggered.current = true;
        setTextAreaValue(articleTextFromQuery);
        setActiveTab('text');
        formElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => {
          try {
            textFormRef.current?.requestSubmit();
          } catch (err) {
            console.error('Error submitting text form:', err);
          }
        }, 500);
      } else if (articleUrlFromQuery) {
        analysisTriggered.current = true;
        setUrlValue(articleUrlFromQuery);
        setActiveTab('url');
        formElement?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        setTimeout(() => {
          try {
            urlFormRef.current?.requestSubmit();
          } catch (err) {
            console.error('Error submitting URL form:', err);
          }
        }, 500);
      }
    } catch (error) {
      console.error('Error in auto-submit:', error);
      analysisTriggered.current = false;
    }
  }, [articleTextFromQuery, articleUrlFromQuery]);


  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  useEffect(() => {
    if (state.success && state.result && firestore && user) {
      resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

      const analysisData = {
        ...state.result,
        articleText: state.articleText || '',
        createdAt: serverTimestamp(),
        isFavorite: false,
      };

      const resultsCol = collection(firestore, 'users', user.uid, 'analysis_results');
      addDocumentNonBlocking(resultsCol, analysisData);

      // Emit event to trigger refreshes in History and Stats pages
      // Wait 2 seconds for Firestore to save before notifying other pages
      setTimeout(() => {
        console.log('🔔 Emitting analysis-completed event');
        dataSyncEmitter.emit('analysis-completed');
      }, 2000);

    }
    if (!state.success && state.error) {
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: state.error,
      });
    }
  }, [state, toast, firestore, user]);

  return (
    <main className="container mx-auto px-4 py-8 sm:py-16 max-w-4xl">
      <div className="flex flex-col items-center text-center mb-12">
        <Badge variant="outline" className="mb-4 bg-primary/10 text-primary border-primary/20 animate-in fade-in zoom-in-90 duration-500">
          Powered by Advanced AI & NLP + Real-Time News
        </Badge>
        <h1 className="text-4xl sm:text-6xl font-headline font-bold tracking-tight animate-in fade-in slide-in-from-top-4 duration-700 delay-100">
          Detect Fake News with <span className="text-primary">AI Precision</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl animate-in fade-in slide-in-from-top-4 duration-700 delay-200">
          Advanced machine learning algorithms analyze news articles in real-time, providing instant credibility assessment with explainable AI insights and trending news from multiple sources.
        </p>
      </div>

      <Card className="mb-8 shadow-lg animate-in fade-in duration-700 delay-300" id="analysis-form">
        <CardHeader>
          <CardTitle>Analyze News</CardTitle>
          <CardDescription>
            Choose to analyze by pasting article text or providing a URL.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="text">Article Text</TabsTrigger>
              <TabsTrigger value="url">Article URL</TabsTrigger>
            </TabsList>
            <TabsContent value="text" className="pt-4">
              <form ref={textFormRef} action={formAction} className="space-y-4">
                <div className="grid w-full gap-1.5">
                  <Label htmlFor="articleText" className="sr-only">Article Text</Label>
                  <Textarea
                    id="articleText"
                    name="articleText"
                    placeholder="Paste the full article text here... (minimum 100 characters)"
                    className="min-h-[200px] text-base"
                    required
                    minLength={100}
                    defaultValue={textAreaValue}
                    key={`text-input-${activeTab}`}
                  />
                </div>
                <div className="flex justify-end">
                  <SubmitButton />
                </div>
              </form>
            </TabsContent>
            <TabsContent value="url" className="pt-4">
              <form ref={urlFormRef} action={formAction} className="space-y-4">
                <div className="grid w-full gap-1.5">
                  <Label htmlFor="articleUrl" className="sr-only">Article URL</Label>
                  <div className="relative flex items-center">
                    <Link2 className="absolute left-3 h-4 w-4 text-muted-foreground" />
                    <Input
                      id="articleUrl"
                      name="articleUrl"
                      type="url"
                      placeholder="https://example.com/news-article (not social media)"
                      className="pl-10 text-base"
                      required
                      suppressHydrationWarning
                      defaultValue={urlValue}
                      key={`url-input-${activeTab}`}
                    />
                  </div>
                  <p className="text-xs text-muted-foreground mt-2">
                    💡 <strong>Tip:</strong> Some news sites block automated access. If the URL fails, switch to the "Article Text" tab and paste the content directly.
                  </p>
                </div>
                <div className="flex justify-end">
                  <SubmitButton />
                </div>
              </form>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>

      <div ref={resultsRef} className="mt-8">
        {state.success && state.result && (
          <ResultsSection result={state.result} originalText={state.articleText || ""} />
        )}
      </div>

    </main>
  );
}


export default function HomePage() {
  return (
    <Suspense>
      <Home />
    </Suspense>
  );
}
