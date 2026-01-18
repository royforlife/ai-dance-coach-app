import React, { useState, useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Play, CheckCircle, Lock, Trophy, ArrowRight, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils";

interface DanceSegment {
  id: string;
  title: string;
  duration: string;
  difficulty: "Easy" | "Medium" | "Hard";
  status: "locked" | "unlocked" | "completed";
  score?: number;
}

export default function LearningMode() {
  const { user, isAuthenticated } = useAuth();
  const [activeSegment, setActiveSegment] = useState<string | null>(null);
  const [danceId] = useState(1); // Default dance for demo

  // Fetch dance segments
  const { data: segments = [], isLoading: segmentsLoading } = trpc.dance.getSegments.useQuery(
    { danceId },
    { enabled: true }
  );

  // Fetch user's learning session
  const { data: session } = trpc.progress.getSessionByDance.useQuery(
    { danceId },
    { enabled: isAuthenticated }
  );

  // Parse completed segments
  const completedSegmentIds = session?.completedSegments
    ? JSON.parse(session.completedSegments)
    : [];

  // Map segments to UI format
  const uiSegments: DanceSegment[] = segments.map((seg, index) => {
    const isCompleted = completedSegmentIds.includes(seg.id);
    const isUnlocked = index === 0 || completedSegmentIds.includes(segments[index - 1]?.id);
    
    return {
      id: seg.id.toString(),
      title: seg.title,
      duration: `${Math.floor((seg.endTime - seg.startTime) / 60)}:${String((seg.endTime - seg.startTime) % 60).padStart(2, '0')}`,
      difficulty: seg.difficulty.charAt(0).toUpperCase() + seg.difficulty.slice(1) as "Easy" | "Medium" | "Hard",
      status: isCompleted ? "completed" : isUnlocked ? "unlocked" : "locked",
      score: isCompleted ? 85 : 0, // TODO: Get actual score from attempts
    };
  });

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-2xl font-bold mb-4">Please sign in to access Learning Mode</h2>
          <Button onClick={() => window.location.href = getLoginUrl()}>Sign In</Button>
        </div>
      </div>
    );
  }

  if (segmentsLoading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center">
        <div className="text-slate-400">Loading...</div>
      </div>
    );
  }

  const totalProgress = uiSegments.length > 0
    ? Math.round((uiSegments.filter((s) => s.status === "completed").length / uiSegments.length) * 100)
    : 0;

  return (
    <div className="min-h-screen bg-black text-white p-6 relative overflow-hidden">
      {/* Background Image */}
      <div 
        className="absolute inset-0 z-0 opacity-30 bg-cover bg-center"
        style={{ backgroundImage: "url('/images/learning-mode-bg.jpg')" }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-black/50 via-black/80 to-black" />

      <div className="relative z-10 max-w-4xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-cyan-400 to-purple-500 mb-2">
              Learning Mode
            </h1>
            <p className="text-slate-400">Master the dance step by step</p>
          </div>
          <div className="text-right">
            <div className="text-2xl font-bold text-cyan-400">{totalProgress}%</div>
            <div className="text-xs text-slate-500 uppercase tracking-wider">Total Progress</div>
          </div>
        </div>

        {/* Main Content Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Left Column: Segment List */}
          <div className="lg:col-span-2 space-y-4">
            {uiSegments.map((segment, index) => (
              <Card
                key={segment.id}
                className={cn(
                  "p-4 border-l-4 transition-all duration-300 hover:translate-x-1",
                  segment.status === "locked"
                    ? "bg-slate-900/50 border-slate-700 opacity-50"
                    : segment.status === "completed"
                    ? "bg-slate-900/80 border-green-500 shadow-[0_0_15px_rgba(34,197,94,0.1)]"
                    : "bg-slate-800/90 border-cyan-500 shadow-[0_0_15px_rgba(6,182,212,0.2)]"
                )}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4">
                    <div
                      className={cn(
                        "w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold",
                        segment.status === "completed"
                          ? "bg-green-500/20 text-green-400"
                          : segment.status === "locked"
                          ? "bg-slate-800 text-slate-600"
                          : "bg-cyan-500/20 text-cyan-400"
                      )}
                    >
                      {segment.status === "completed" ? (
                        <CheckCircle className="w-5 h-5" />
                      ) : segment.status === "locked" ? (
                        <Lock className="w-4 h-4" />
                      ) : (
                        index + 1
                      )}
                    </div>
                    <div>
                      <h3 className={cn("font-bold", segment.status === "locked" ? "text-slate-500" : "text-white")}>
                        {segment.title}
                      </h3>
                      <div className="flex items-center space-x-3 text-xs text-slate-400 mt-1">
                        <span>{segment.duration}</span>
                        <span className="w-1 h-1 rounded-full bg-slate-600" />
                        <span
                          className={cn(
                            segment.difficulty === "Hard"
                              ? "text-red-400"
                              : segment.difficulty === "Medium"
                              ? "text-yellow-400"
                              : "text-green-400"
                          )}
                        >
                          {segment.difficulty}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center space-x-4">
                    {segment.score && (
                      <div className="text-right">
                        <div className="text-lg font-bold text-green-400">{segment.score}</div>
                        <div className="text-[10px] text-slate-500 uppercase">Score</div>
                      </div>
                    )}
                    {segment.status !== "locked" && (
                      <Button
                        size="sm"
                        variant={segment.status === "completed" ? "outline" : "default"}
                        className={cn(
                          segment.status === "completed"
                            ? "border-slate-600 text-slate-400 hover:text-white"
                            : "bg-cyan-600 hover:bg-cyan-700 text-white"
                        )}
                        onClick={() => setActiveSegment(segment.id)}
                      >
                        {segment.status === "completed" ? <RotateCcw className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            ))}
          </div>

          {/* Right Column: Stats & Info */}
          <div className="space-y-6">
            <Card className="p-6 bg-slate-900/80 border-slate-800 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-4 flex items-center">
                <Trophy className="w-5 h-5 text-yellow-500 mr-2" />
                Your Stats
              </h3>
              <div className="space-y-4">
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-400">Accuracy</span>
                    <span className="text-cyan-400">87%</span>
                  </div>
                  <Progress value={87} className="h-2 bg-slate-800" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-400">Rhythm</span>
                    <span className="text-purple-400">92%</span>
                  </div>
                  <Progress value={92} className="h-2 bg-slate-800" />
                </div>
                <div>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-slate-400">Energy</span>
                    <span className="text-yellow-400">75%</span>
                  </div>
                  <Progress value={75} className="h-2 bg-slate-800" />
                </div>
              </div>
            </Card>

            <Card className="p-6 bg-gradient-to-br from-purple-900/50 to-slate-900/50 border-purple-500/30 backdrop-blur-sm">
              <h3 className="text-lg font-bold text-white mb-2">Pro Tip</h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                Focus on your hip movement in Verse 1. Keep your knees slightly bent to maintain better balance and flow.
              </p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
