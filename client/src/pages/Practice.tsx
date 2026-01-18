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
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const [poseDetector, setPoseDetector] = useState<any>(null);
  const [isLoadingPose, setIsLoadingPose] = useState(false);
  const userVideoRef = React.useRef<HTMLVideoElement>(null);
  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const animationFrameRef = React.useRef<number | undefined>(undefined);
  const { user, isAuthenticated } = useAuth();
  
   // Initialize MediaPipe Pose
  useEffect(() => {
    let mounted = true;
    
    const initializePose = async () => {
      try {
        setIsLoadingPose(true);
        
        // Check if Pose is available from CDN
        if (typeof (window as any).Pose === 'undefined') {
          console.error('MediaPipe Pose not loaded from CDN');
          toast.error('Pose detection library failed to load');
          setIsLoadingPose(false);
          return;
        }
        
        const Pose = (window as any).Pose;
        const pose = new Pose({
          locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
          },
        });
        
        console.log('Initializing MediaPipe Pose with model:', selectedModel);
        
        pose.setOptions({
          modelComplexity: selectedModel === "leg_focus" ? 2 : selectedModel === "full_body" ? 1 : 0,
          smoothLandmarks: true,
          enableSegmentation: false,
          smoothSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });
        
        pose.onResults((results: any) => {
          if (!mounted) return;
          
          console.log("Pose results received:", {
            hasLandmarks: !!results.poseLandmarks,
            landmarkCount: results.poseLandmarks?.length || 0
          });
          
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext("2d");
          
          if (!canvas || !ctx) {
            console.warn("Canvas or context not available");
            return;
          }
          
          if (results.image && userVideoRef.current) {
            // Match canvas size to video element size
            const video = userVideoRef.current;
            if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
              canvas.width = video.videoWidth;
              canvas.height = video.videoHeight;
              console.log('Canvas resized to:', canvas.width, 'x', canvas.height);
            }
            
            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw pose landmarks
            if (results.poseLandmarks && results.poseLandmarks.length > 0) {
              console.log("Drawing pose landmarks...");
              drawPoseLandmarks(ctx, results.poseLandmarks, canvas.width, canvas.height);
            } else {
              console.warn("No pose landmarks detected");
            }
          }
        });
        
        setPoseDetector(pose);
        setIsLoadingPose(false);
        console.log("MediaPipe Pose initialized successfully");
      } catch (err) {
        console.error("Failed to initialize pose detection:", err);
        setIsLoadingPose(false);
      }
    }
    
    initializePose();
    
    return () => {
      mounted = false;
    };
  }, [selectedModel]);
  
  // Helper function to draw pose landmarks
  const drawPoseLandmarks = (ctx: CanvasRenderingContext2D, landmarks: any[], width: number, height: number) => {
    // Define connections based on model type
    const connections = [
      [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Arms
      [11, 23], [12, 24], [23, 24], // Torso
      [23, 25], [25, 27], [27, 29], [29, 31], // Left leg
      [24, 26], [26, 28], [28, 30], [30, 32], // Right leg
    ];
    
    // Draw connections
    ctx.strokeStyle = "#00FFFF";
    ctx.lineWidth = 3;
    ctx.shadowColor = "#00FFFF";
    ctx.shadowBlur = 10;
    
    connections.forEach(([start, end]) => {
      const startPoint = landmarks[start];
      const endPoint = landmarks[end];
      
      if (startPoint && endPoint && startPoint.visibility > 0.5 && endPoint.visibility > 0.5) {
        ctx.beginPath();
        ctx.moveTo(startPoint.x * width, startPoint.y * height);
        ctx.lineTo(endPoint.x * width, endPoint.y * height);
        ctx.stroke();
      }
    });
    
    // Draw keypoints
    ctx.fillStyle = "#FF00FF";
    ctx.shadowColor = "#FF00FF";
    landmarks.forEach((landmark: any, index: number) => {
      if (landmark.visibility > 0.5) {
        ctx.beginPath();
        ctx.arc(landmark.x * width, landmark.y * height, 6, 0, 2 * Math.PI);
        ctx.fill();
      }
    });
    
    ctx.shadowBlur = 0;
  };

  // Get video info from URL params or state
  const urlParams = new URLSearchParams(window.location.search);
  const videoUrl = decodeURIComponent(urlParams.get("videoUrl") || "");
  const videoType = (urlParams.get("videoType") as "youtube" | "upload") || "youtube";

  const recordAttemptMutation = trpc.practice.recordAttempt.useMutation();

  useEffect(() => {
    console.log("Video URL:", videoUrl);
    console.log("Video Type:", videoType);
    if (!videoUrl) {
      console.warn("No video URL found, redirecting to home");
      setLocation("/");
    }
  }, [videoUrl, videoType, setLocation]);

  const handleStartPractice = async () => {
    try {
      // Request camera access
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720, facingMode: "user" },
        audio: false,
      });
      
      setCameraStream(stream);
      
      // Attach stream to video element
      if (userVideoRef.current) {
        userVideoRef.current.srcObject = stream;
        await userVideoRef.current.play();
        
        // Wait for video to be ready
        await new Promise(resolve => setTimeout(resolve, 500));
      }
      
      setIsPracticing(true);
      setIsDetecting(true);
      
      console.log("Pose detector ready:", !!poseDetector);
      console.log("User video ready:", !!userVideoRef.current);
      
      // Start pose detection loop
      if (poseDetector && userVideoRef.current) {
        console.log("Starting pose detection loop...");
        
        const detectPose = async () => {
          const video = userVideoRef.current;
          if (!video || !poseDetector) {
            console.warn("Detection stopped: missing video or detector");
            return;
          }
          
          try {
            await poseDetector.send({ image: video });
          } catch (err) {
            console.error("Pose detection error:", err);
          }
          
          // Continue loop
          animationFrameRef.current = requestAnimationFrame(detectPose);
        };
        
        detectPose();
      } else {
        console.error("Cannot start detection - poseDetector or video not ready");
      }
      
      toast.success("Practice started! Follow the reference video.");
    } catch (err: any) {
      console.error("Camera access error:", err);
      toast.error("Failed to access camera: " + err.message);
    }
  };

  const handleStopPractice = async () => {
    // Stop camera stream
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    
    if (userVideoRef.current) {
      userVideoRef.current.srcObject = null;
    }
    
    // Stop pose detection loop
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }
    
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
    // Stop camera if still running
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    
    if (userVideoRef.current) {
      userVideoRef.current.srcObject = null;
    }
    
    setScore(null);
    setIsPracticing(false);
    setIsDetecting(false);
    setShowAnalysis(false);
  };
  
  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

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
                <div className="relative w-full h-full">
                  <video
                    ref={userVideoRef}
                    className="absolute inset-0 w-full h-full object-cover"
                    playsInline
                    muted
                    style={{ transform: "scaleX(-1)" }} // Mirror effect
                  />
                  <canvas
                    ref={canvasRef}
                    className="absolute inset-0 w-full h-full"
                    style={{ 
                      transform: "scaleX(-1)",
                      zIndex: 10,
                      pointerEvents: "none"
                    }}
                  />
                </div>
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
