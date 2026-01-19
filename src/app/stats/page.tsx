
"use client";

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import { cn } from "@/lib/utils";
import { AlertTriangle, BarChart, CheckCircle, FileText, Star, Loader } from "lucide-react";
import React, { useMemo, useEffect, useState } from "react";
import { PieChart, Pie, Cell, Tooltip } from "recharts";
import { dataSyncEmitter } from "@/lib/data-sync";
import {
  useCollection,
  useFirebase,
  useUser,
  initiateAnonymousSignIn,
  useMemoFirebase
} from "@/firebase";
import { collection, query } from "firebase/firestore";
import { Skeleton } from "@/components/ui/skeleton";

interface AnalysisResult {
    id: string;
    prediction: 'Fake' | 'Real';
    isFavorite?: boolean;
}

const StatCard = ({
  title,
  value,
  icon: Icon,
  className,
  isLoading,
}: {
  title: string;
  value: number;
  icon: React.ElementType;
  className?: string;
  isLoading?: boolean;
}) => (
  <Card
    className={cn(
      "bg-card/10 backdrop-blur-lg border-card-foreground/10 shadow-lg text-foreground",
      "transition-all duration-300 hover:border-primary/50 hover:shadow-primary/20 hover:scale-105",
      className
    )}
  >
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-muted-foreground">{title}</CardTitle>
      <Icon className="h-6 w-6 text-muted-foreground" />
    </CardHeader>
    <CardContent>
      {isLoading ? (
        <Skeleton className="h-12 w-24 mt-1" />
      ) : (
        <div className="text-5xl font-bold">{value}</div>
      )}
    </CardContent>
  </Card>
);

export default function StatsPage() {
  const { firestore, auth } = useFirebase();
  const { user, isUserLoading } = useUser();
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (!isUserLoading && !user && auth) {
      initiateAnonymousSignIn(auth);
    }
  }, [isUserLoading, user, auth]);

  // Listen for analysis completed events and trigger data refresh
  useEffect(() => {
    const unsubscribe = dataSyncEmitter.onRefreshNeeded(() => {
      console.log('✅ Refreshing stats data...');
      setRefreshTrigger(prev => prev + 1); // Trigger a state change to refetch
    });

    return unsubscribe;
  }, []);

  const analysisQuery = useMemoFirebase(() => {
    if (!firestore || !user) return null;
    return query(collection(firestore, 'users', user.uid, 'analysis_results'));
  }, [firestore, user, refreshTrigger]); // Add refreshTrigger as dependency

  const { data: analysisResults, isLoading: isCollectionLoading } = useCollection<AnalysisResult>(analysisQuery);

  const stats = useMemo(() => {
    if (!analysisResults) {
      return { total: 0, fake: 0, real: 0, favorites: 0 };
    }
    return {
      total: analysisResults.length,
      fake: analysisResults.filter((r) => r.prediction === "Fake").length,
      real: analysisResults.filter((r) => r.prediction === "Real").length,
      favorites: analysisResults.filter((r) => r.isFavorite).length,
    };
  }, [analysisResults]);

  const chartData = useMemo(
    () => [
      { name: "Fake News", value: stats.fake, fill: "hsl(var(--destructive))" },
      { name: "Real News", value: stats.real, fill: "hsl(var(--accent))" },
    ],
    [stats]
  );

  const statCards = [
    { title: "Total Analyzed", value: stats.total, icon: FileText, className: "hover:border-blue-400/50" },
    { title: "Fake News Detected", value: stats.fake, icon: AlertTriangle, className: "hover:border-destructive/50" },
    { title: "Real News", value: stats.real, icon: CheckCircle, className: "hover:border-accent/50" },
    { title: "Favorites", value: stats.favorites, icon: Star, className: "hover:border-yellow-400/50" },
  ];

  const isLoading = isUserLoading || isCollectionLoading;

  return (
    <main className="container mx-auto px-4 py-8 sm:py-16 max-w-5xl">
      <div className="flex flex-col items-center text-center mb-12 animate-in fade-in slide-in-from-top-4 duration-500">
        <h1 className="text-4xl sm:text-6xl font-headline font-bold tracking-tight">
          AI Precision <span className="text-primary">Statistics</span>
        </h1>
        <p className="mt-6 text-lg text-muted-foreground max-w-2xl">
          View your news analysis history and statistics. Understand your reading patterns and the prevalence of fake news in your feed.
        </p>
      </div>

      <div className="bg-card/5 backdrop-blur-xl border border-border/10 rounded-xl shadow-2xl p-6 animate-in fade-in-50 duration-500 delay-200">
          <CardTitle className="flex items-center gap-2 text-2xl font-bold mb-6">
            <BarChart className="h-7 w-7 text-primary" />
            Your Statistics
          </CardTitle>
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            {statCards.map((stat) => (
              <StatCard key={stat.title} {...stat} isLoading={isLoading} />
            ))}
          </div>

          <div className="mt-8 grid">
             <Card className="bg-card/10 backdrop-blur-lg border-card-foreground/10 shadow-lg text-foreground">
              <CardHeader>
                <CardTitle>News Analysis Breakdown</CardTitle>
              </CardHeader>
              <CardContent className="flex items-center justify-center min-h-[250px]">
                {isLoading ? (
                    <Loader className="h-12 w-12 animate-spin text-primary" />
                ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 items-center gap-8 w-full max-w-lg">
                  <ChartContainer
                    config={{}}
                    className="mx-auto aspect-square h-full w-full max-w-[200px]"
                  >
                    <PieChart>
                      <Tooltip
                        cursor={false}
                        content={<ChartTooltipContent hideLabel />}
                      />
                      <Pie
                        data={chartData}
                        dataKey="value"
                        nameKey="name"
                        innerRadius={50}
                        outerRadius={70}
                        strokeWidth={2}
                        paddingAngle={5}
                        cornerRadius={5}
                      >
                        {chartData.map((entry, index) => (
                          <Cell
                            key={`cell-${index}`}
                            fill={entry.fill}
                          />
                        ))}
                      </Pie>
                    </PieChart>
                  </ChartContainer>
                  <div className="flex flex-col gap-4">
                     <div className="flex items-center gap-2">
                         <div className="w-4 h-4 rounded-sm" style={{backgroundColor: 'hsl(var(--destructive))'}} />
                         <span className="text-muted-foreground">Fake News ({stats.fake})</span>
                     </div>
                      <div className="flex items-center gap-2">
                          <div className="w-4 h-4 rounded-sm" style={{backgroundColor: 'hsl(var(--accent))'}} />
                          <span className="text-muted-foreground">Real News ({stats.real})</span>
                      </div>
                  </div>
                </div>
                )}
              </CardContent>
            </Card>
          </div>
      </div>
    </main>
  );
}
