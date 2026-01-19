
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { dataSyncEmitter } from '@/lib/data-sync';
import {
  useFirebase,
  useUser,
  initiateAnonymousSignIn,
  useCollection,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  useMemoFirebase,
} from '@/firebase';
import { collection, query, orderBy, doc, Timestamp } from 'firebase/firestore';
import { formatDistanceToNow } from 'date-fns';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Star, Trash2, Download, Eye, AlertTriangle, Loader, History as HistoryIcon, Bot, Sparkles, Newspaper } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { HighlightedText } from '@/components/highlighted-text';


interface AnalysisResult {
    id: string;
    prediction: 'Fake' | 'Real';
    confidenceScore: number;
    articleText: string;
    summary: string;
    keywords: string;
    reasoning: string;
    createdAt: Timestamp; // Firestore timestamp
    isFavorite: boolean;
}

const AnalysisDetailDialog = ({ result, onOpenChange }: { result: AnalysisResult | null; onOpenChange: (open: boolean) => void }) => {
  if (!result) return null;

  return (
    <Dialog open={!!result} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-3xl">
        <DialogHeader>
          <DialogTitle>Analysis Details</DialogTitle>
          <DialogDescription>
            Full report for the analyzed article from {formatDistanceToNow(result.createdAt.toDate(), { addSuffix: true })}.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-6 py-4 max-h-[70vh] overflow-y-auto pr-4">
          {/* Prediction & Confidence */}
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
          <Separator />
          {/* Summary */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2"><Bot /> AI Summary</h3>
            <p className="text-muted-foreground leading-relaxed">{result.summary}</p>
          </div>
          <Separator />
          {/* Reasoning */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2"><Sparkles /> AI Reasoning</h3>
            <p className="text-muted-foreground leading-relaxed">{result.reasoning}</p>
          </div>
          <Separator />
          {/* Keyword Analysis */}
          <div className="space-y-4">
            <h3 className="text-lg font-semibold flex items-center gap-2"><Newspaper /> Keyword Analysis</h3>
            <Card className="bg-background/50 p-4 max-h-72 overflow-y-auto">
              <HighlightedText text={result.articleText} keywords={result.keywords} />
            </Card>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}


const HistoryItem = ({
  result,
  userId,
  onViewDetails,
  onExport,
  isExporting,
}: {
  result: AnalysisResult;
  userId: string;
  onViewDetails: (result: AnalysisResult) => void;
  onExport: (result: AnalysisResult) => void;
  isExporting: boolean;
}) => {
  const { firestore } = useFirebase();

  const handleFavoriteToggle = () => {
    if (!firestore || !userId) return;
    const docRef = doc(firestore, 'users', userId, 'analysis_results', result.id);
    updateDocumentNonBlocking(docRef, { isFavorite: !result.isFavorite });
  };

  const formattedDate = result.createdAt
    ? formatDistanceToNow(result.createdAt.toDate(), { addSuffix: true })
    : 'Just now';

  return (
    <Card className="bg-card/50 transition-all duration-300 hover:bg-card/70 hover:shadow-lg">
      <CardContent className="p-6">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-3 gap-2">
          <div className="flex items-center gap-4">
             <Badge
              variant={result.prediction === "Real" ? "default" : "destructive"}
              className={`text-md px-3 py-1 ${result.prediction === "Real" ? 'bg-accent text-accent-foreground hover:bg-accent/90' : ''}`}
            >
              {result.prediction}
            </Badge>
            <span className="text-sm font-medium text-muted-foreground">
              {result.confidenceScore}% confident
            </span>
          </div>
          <span className="text-xs text-muted-foreground mt-2 sm:mt-0">{formattedDate}</span>
        </div>
        <p className="text-muted-foreground line-clamp-3 mb-4 leading-relaxed">
          {result.articleText}
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" onClick={() => onViewDetails(result)}>
            <Eye className="mr-2" /> View Details
          </Button>
          <Button variant={result.isFavorite ? "default" : "outline"} size="sm" onClick={handleFavoriteToggle}>
            <Star className={`mr-2 ${result.isFavorite ? 'text-yellow-400 fill-yellow-400' : ''}`} />
            {result.isFavorite ? 'Favorited' : 'Favorite'}
          </Button>
           <Button variant="outline" size="sm" onClick={() => onExport(result)} disabled={isExporting}>
            {isExporting ? <Loader className="mr-2 animate-spin" /> : <Download className="mr-2" />}
            {isExporting ? 'Exporting...' : 'Export'}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};


const HistorySkeleton = () => (
    <Card className="bg-card/50">
        <CardContent className="p-6">
            <div className="flex justify-between items-center mb-3">
                <div className="flex items-center gap-4">
                    <Skeleton className="h-7 w-20" />
                    <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-4 w-16" />
            </div>
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-full mb-2" />
            <Skeleton className="h-4 w-3/4 mb-4" />
            <div className="flex items-center gap-2">
                <Skeleton className="h-9 w-32" />
                <Skeleton className="h-9 w-28" />
                <Skeleton className="h-9 w-28" />
            </div>
        </CardContent>
    </Card>
);

export default function HistoryPage() {
  const { firestore, auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const [viewingResult, setViewingResult] = useState<AnalysisResult | null>(null);
  const [exportingId, setExportingId] = useState<string | null>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);
  
  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  // Listen for analysis completed events and trigger data refresh
  useEffect(() => {
    const unsubscribe = dataSyncEmitter.onRefreshNeeded(() => {
      console.log('✅ Refreshing history data...');
      setRefreshTrigger(prev => prev + 1); // Trigger a state change to refetch
    });

    return unsubscribe;
  }, []);

  const analysisQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(
      collection(firestore, 'users', user.uid, 'analysis_results'),
      orderBy('createdAt', 'desc')
    );
  }, [firestore, user, refreshTrigger]); // Add refreshTrigger as dependency

  const { data: analysisResults, isLoading: isCollectionLoading } = useCollection<AnalysisResult>(analysisQuery);

  const handleClearHistory = () => {
    if (!firestore || !analysisResults || !user) return;
    analysisResults.forEach(result => {
      const docRef = doc(firestore, 'users', user.uid, 'analysis_results', result.id);
      deleteDocumentNonBlocking(docRef);
    });
  };

  const handleExport = async (result: AnalysisResult) => {
    setExportingId(result.id);
    try {
        const { default: jsPDF } = await import('jspdf');
        const doc = new jsPDF();

        doc.setFont('helvetica', 'bold');
        doc.setFontSize(22);
        doc.text('TruthLens AI - Analysis Report', 14, 22);

        doc.setFontSize(10);
        doc.setTextColor(100);
        doc.setFont('helvetica', 'normal');
        doc.text(`Analyzed on: ${result.createdAt.toDate().toLocaleString()}`, 14, 30);

        doc.setLineWidth(0.5);
        doc.line(14, 34, 196, 34);

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Prediction:', 14, 44);
        doc.setFont('helvetica', 'normal');
        const predictionColor = result.prediction === 'Real' ? [3, 107, 41] : [220, 53, 69];
        doc.setTextColor(predictionColor[0], predictionColor[1], predictionColor[2]);
        doc.text(result.prediction, 55, 44);
        doc.setTextColor(0);
        doc.text(`(${result.confidenceScore}% confident)`, 70, 44);
        
        let yPos = 58;

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('AI Summary:', 14, yPos);
        yPos += 6;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        const summaryLines = doc.splitTextToSize(result.summary, 180);
        doc.text(summaryLines, 14, yPos);
        yPos += summaryLines.length * 5 + 8;

        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Reasoning:', 14, yPos);
        yPos += 6;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        const reasoningLines = doc.splitTextToSize(result.reasoning, 180);
        doc.text(reasoningLines, 14, yPos);
        yPos += reasoningLines.length * 5 + 8;
        
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Keywords:', 14, yPos);
        yPos += 6;
        doc.setFontSize(11);
        doc.setFont('helvetica', 'normal');
        const keywordsLines = doc.splitTextToSize(result.keywords, 180);
        doc.text(keywordsLines, 14, yPos);

        doc.addPage();
        yPos = 22;
        doc.setFontSize(12);
        doc.setFont('helvetica', 'bold');
        doc.text('Original Article Text:', 14, yPos);
        yPos += 8;
        doc.setFontSize(10);
        doc.setFont('helvetica', 'normal');
        const articleLines = doc.splitTextToSize(result.articleText, 180);
        doc.text(articleLines, 14, yPos);

        doc.save(`truthlens-analysis-${result.id}.pdf`);
    } catch (e) {
        console.error("Failed to generate PDF", e);
    } finally {
        setExportingId(null);
    }
};

  const isLoading = isUserLoading || isCollectionLoading;

  return (
    <main className="container mx-auto px-4 py-8 sm:py-16 max-w-5xl">
       <div className="flex flex-col sm:flex-row justify-between items-center mb-12 gap-4 animate-in fade-in slide-in-from-top-4 duration-500">
            <div className='text-center sm:text-left'>
                <h1 className="text-4xl sm:text-5xl font-headline font-bold tracking-tight flex items-center gap-3 justify-center sm:justify-start">
                    <HistoryIcon className="h-10 w-10 text-primary" />
                    Analysis History
                </h1>
                <p className="mt-4 text-lg text-muted-foreground">
                    Review your past analyses and manage your saved results.
                </p>
            </div>
            <AlertDialog>
                <AlertDialogTrigger asChild>
                    <Button variant="destructive" size="lg" disabled={isLoading || !analysisResults || analysisResults.length === 0}>
                        <Trash2 className="mr-2" /> Clear History
                    </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                    <AlertDialogHeader>
                    <AlertDialogTitle>Are you absolutely sure?</AlertDialogTitle>
                    <AlertDialogDescription>
                        This action cannot be undone. This will permanently delete all your analysis history.
                    </AlertDialogDescription>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction onClick={handleClearHistory} className="bg-destructive hover:bg-destructive/90">
                        Yes, clear history
                    </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </AlertDialog>
        </div>


      <div className="space-y-6 animate-in fade-in-50 duration-500 delay-200">
        {isLoading ? (
          [...Array(3)].map((_, i) => <HistorySkeleton key={i} />)
        ) : analysisResults && analysisResults.length > 0 ? (
          analysisResults.map(result => <HistoryItem 
            key={result.id} 
            result={result} 
            userId={user!.uid} 
            onViewDetails={setViewingResult}
            onExport={handleExport}
            isExporting={exportingId === result.id}
          />)
        ) : (
          <Card className="bg-card/50 animate-in fade-in">
            <CardContent className="p-10 flex flex-col items-center justify-center text-center">
                <AlertTriangle className="h-16 w-16 text-muted-foreground/50 mb-4" />
                <h3 className="text-xl font-semibold">No History Found</h3>
                <p className="text-muted-foreground mt-2">
                    You haven't analyzed any articles yet. Start by analyzing one on the main page.
                </p>
            </CardContent>
          </Card>
        )}
      </div>
      <AnalysisDetailDialog result={viewingResult} onOpenChange={() => setViewingResult(null)} />
    </main>
  );
}
