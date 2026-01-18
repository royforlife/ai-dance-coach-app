import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { useLocation } from "wouter";
import { ArrowLeft, Play, Pause, RotateCcw, Camera, Video } from "lucide-react";
import { ModelSelector, type PoseModel } from "@/components/ModelSelector";
import { VideoAnalysis } from "@/components/VideoAnalysis";
import { useAuth } from "@/_core/hooks/useAuth";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

interface PracticeProps {
  videoUrl: string;
  videoType: "youtube" | "upload";
}

export default function Practice() {
  const [location, setLocation] = useLocation();
  const [selectedModel, setSelectedModel] = useState<PoseModel>("full_body");
  const [isDetecting, setIsDetecting] = useState(false);
  const [isPracticing, setIsPracticing] = useState(false);
  const [score, setScore] = useState<number | null>(null);
  const [showAnalysis, setShowAnalysis] = useState(false);
  // Use pose detection hook
  // const { videoRef, canvasRef, isLoading: poseLoading, error: poseError, isDetecting: poseActive, startDetection, stopDetection } = usePoseDetection({
  //   model: selectedModel,
  //   onPoseDetected: (landmarks) => {
  //     console.log("Pose detected:", landmarks);
  //   },
  // });
  const { user, isAuthenticated } = useAuth();

  // Get video info from URL params or state
  const urlParams = new URLSearchParams(window.location.search);
  const videoUrl = urlParams.get("videoUrl") || "";
  const videoType = (urlParams.get("videoType") as "youtube" | "upload") || "youtube";

  const recordAttemptMutation = trpc.practice.recordAttempt.useMutation();

  useEffect(() => {
    if (!videoUrl) {
      setLocation("/");
    }
  }, [videoUrl, setLocation]);

  const handleStartPractice = async () => {
    setIsPracticing(true);
    setIsDetecting(true);
    // await startDetection(); // Uncomment when MediaPipe is ready
    toast.success("Practice started! Follow the reference video.");
  };

  const handleStopPractice = async () => {
    // stopDetection(); // Uncomment when MediaPipe is ready
    setIsPracticing(false);
    setIsDetecting(false);

    // Simulate score calculation
    const mockScore = Math.floor(Math.random() * 30) + 70; // 70-100
    setScore(mockScore);

    // Record attempt if authenticated
    if (isAuthenticated && user) {
      try {
        await recordAttemptMutation.mutateAsync({
          score: mockScore,
          duration: 30000, // 30 seconds mock
          model: selectedModel,
          feedback: JSON.stringify(["Good posture", "Keep rhythm steady"]),
        });
        toast.success("Practice recorded!");
      } catch (err) {
        console.error("Failed to record attempt:", err);
      }
    }
  };

  const handleReset = () => {
    setScore(null);
    setIsPracticing(false);
    setIsDetecting(false);
    setShowAnalysis(false);
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 relative overflow-hidden">
      {/* Background */}
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-black/30 via-black/60 to-black" />
      <div className="absolute inset-0 z-0 bg-[url('/grid.svg')] opacity-20" />

      <main className="relative z-10 container mx-auto max-w-7xl">
        {/* Header */}
        <header className="flex items-center justify-between mb-8">
          <Button
            variant="ghost"
            onClick={() => setLocation("/")}
            className="text-slate-300 hover:text-white"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            Back to Home
          </Button>
          <h1 className="text-2xl font-bold">Practice Mode</h1>
          <div className="w-32" /> {/* Spacer */}
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left: Reference Video */}
          <div className="space-y-4">
            <Card className="p-4 bg-slate-950/80 border-slate-800">
              <h3 className="text-lg font-bold mb-3 flex items-center">
                <Video className="w-5 h-5 mr-2 text-cyan-400" />
                Reference Video
              </h3>
              <div className="aspect-video bg-black rounded-lg overflow-hidden border border-slate-700">
                {videoType === "youtube" ? (
                  <iframe
                    src={videoUrl}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <video
                    src={videoUrl}
                    className="w-full h-full object-cover"
                    controls
                  />
                )}
              </div>
            </Card>

            {/* Model Selector */}
            <Card className="p-4 bg-slate-950/80 border-slate-800">
              <h3 className="text-sm font-bold mb-3 text-slate-400 uppercase tracking-wider">
                Detection Model
              </h3>
              <ModelSelector
                selectedModel={selectedModel}
                onModelChange={setSelectedModel}
                isDetecting={isDetecting}
              />
            </Card>
          </div>

          {/* Right: User Camera/Practice Area */}
          <div className="space-y-4">
            <Card className="p-4 bg-slate-950/80 border-slate-800">
              <h3 className="text-lg font-bold mb-3 flex items-center">
                <Camera className="w-5 h-5 mr-2 text-purple-400" />
                Your Practice
              </h3>
              <div className="aspect-video bg-slate-900 rounded-lg overflow-hidden border border-slate-700 relative">
                <div className="w-full h-full bg-slate-900" />
                {!isPracticing && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-slate-500">Camera will appear here when you start practicing</p>
                  </div>
                )}
                {isDetecting && (
                  <div className="absolute top-4 right-4 px-3 py-1 bg-red-600/90 rounded-full text-xs font-bold flex items-center space-x-2">
                    <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
                    <span>DETECTING</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Controls */}
            <Card className="p-4 bg-slate-950/80 border-slate-800">
              <div className="flex items-center justify-center space-x-4">
                {!isPracticing ? (
                  <Button
                    size="lg"
                    onClick={handleStartPractice}
                    className="bg-cyan-600 hover:bg-cyan-700 text-white shadow-[0_0_20px_rgba(8,145,178,0.4)] px-8"
                  >
                    <Play className="w-5 h-5 mr-2" />
                    Start Practice
                  </Button>
                ) : (
                  <Button
                    size="lg"
                    onClick={handleStopPractice}
                    className="bg-red-600 hover:bg-red-700 text-white shadow-[0_0_20px_rgba(220,38,38,0.4)] px-8"
                  >
                    <Pause className="w-5 h-5 mr-2" />
                    Stop & Evaluate
                  </Button>
                )}
                {score !== null && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={handleReset}
                    className="border-slate-700 text-slate-300 hover:bg-slate-800"
                  >
                    <RotateCcw className="w-5 h-5 mr-2" />
                    Try Again
                  </Button>
                )}
              </div>
            </Card>

            {/* Score Display */}
            {score !== null && (
              <Card className="p-6 bg-gradient-to-br from-purple-950/50 to-cyan-950/50 border-purple-500/30">
                <h3 className="text-2xl font-bold mb-4 text-center">Your Score</h3>
                <div className="text-6xl font-bold text-center mb-4 bg-gradient-to-r from-cyan-400 to-purple-400 bg-clip-text text-transparent">
                  {score}
                </div>
                <Progress value={score} className="h-3 mb-4" />
                <p className="text-center text-slate-300">
                  {score >= 90 ? "Excellent! 🎉" : score >= 75 ? "Great job! 👏" : "Keep practicing! 💪"}
                </p>
                <Button
                  onClick={() => setShowAnalysis(true)}
                  className="w-full mt-4 bg-purple-600 hover:bg-purple-700"
                >
                  View AI Analysis
                </Button>
              </Card>
            )}

            {/* AI Analysis */}
            {showAnalysis && (
              <VideoAnalysis videoUrl={videoUrl} videoType={videoType} />
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
