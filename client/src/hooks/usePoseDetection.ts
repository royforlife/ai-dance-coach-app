import { useEffect, useRef, useState } from "react";
import type { PoseModel } from "@/components/ModelSelector";

interface PoseDetectionOptions {
  model: PoseModel;
  onPoseDetected?: (landmarks: any) => void;
}

export function usePoseDetection(options: PoseDetectionOptions) {
  const { model, onPoseDetected } = options;
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const poseDetectorRef = useRef<any>(null);
  const animationFrameRef = useRef<number | undefined>(undefined);

  // Initialize MediaPipe Pose
  useEffect(() => {
    let mounted = true;

    async function initPose() {
      try {
        setIsLoading(true);
        setError(null);

        // Dynamically import MediaPipe
        const { Pose } = await import("@mediapipe/pose");
        const { Camera } = await import("@mediapipe/camera_utils");

        if (!mounted) return;

        // Configure pose detection based on model
        const poseConfig: any = {
          locateFile: (file: string) => {
            return `https://cdn.jsdelivr.net/npm/@mediapipe/pose/${file}`;
          },
        };

        const pose = new Pose(poseConfig);

        pose.setOptions({
          modelComplexity: model === "leg_focus" ? 2 : model === "full_body" ? 1 : 0,
          smoothLandmarks: true,
          enableSegmentation: false,
          smoothSegmentation: false,
          minDetectionConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        pose.onResults((results: any) => {
          if (!mounted) return;
          
          const canvas = canvasRef.current;
          const ctx = canvas?.getContext("2d");
          
          if (canvas && ctx && results.image) {
            // Clear canvas
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // Draw video frame
            ctx.drawImage(results.image, 0, 0, canvas.width, canvas.height);
            
            // Draw pose landmarks
            if (results.poseLandmarks) {
              drawLandmarks(ctx, results.poseLandmarks, canvas.width, canvas.height);
              onPoseDetected?.(results.poseLandmarks);
            }
          }
        });

        poseDetectorRef.current = pose;
        setIsLoading(false);
      } catch (err: any) {
        if (mounted) {
          setError(err.message || "Failed to initialize pose detection");
          setIsLoading(false);
        }
      }
    }

    initPose();

    return () => {
      mounted = false;
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, [model]);

  // Start/stop detection
  const startDetection = async () => {
    try {
      const video = videoRef.current;
      if (!video || !poseDetectorRef.current) return;

      // Get user camera
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 1280, height: 720 },
        audio: false,
      });

      video.srcObject = stream;
      await video.play();

      setIsDetecting(true);

      // Process frames
      const processFrame = async () => {
        if (!isDetecting || !video || !poseDetectorRef.current) return;

        await poseDetectorRef.current.send({ image: video });
        animationFrameRef.current = requestAnimationFrame(processFrame);
      };

      processFrame();
    } catch (err: any) {
      setError(err.message || "Failed to access camera");
    }
  };

  const stopDetection = () => {
    setIsDetecting(false);
    
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
    }

    const video = videoRef.current;
    if (video && video.srcObject) {
      const stream = video.srcObject as MediaStream;
      stream.getTracks().forEach(track => track.stop());
      video.srcObject = null;
    }
  };

  return {
    videoRef,
    canvasRef,
    isLoading,
    error,
    isDetecting,
    startDetection,
    stopDetection,
  };
}

// Helper function to draw landmarks
function drawLandmarks(
  ctx: CanvasRenderingContext2D,
  landmarks: any[],
  width: number,
  height: number
) {
  // Draw connections
  const connections = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16], // Arms
    [11, 23], [12, 24], [23, 24], // Torso
    [23, 25], [25, 27], [27, 29], [29, 31], // Left leg
    [24, 26], [26, 28], [28, 30], [30, 32], // Right leg
  ];

  ctx.strokeStyle = "#00FFFF";
  ctx.lineWidth = 2;

  connections.forEach(([start, end]) => {
    const startPoint = landmarks[start];
    const endPoint = landmarks[end];

    if (startPoint && endPoint) {
      ctx.beginPath();
      ctx.moveTo(startPoint.x * width, startPoint.y * height);
      ctx.lineTo(endPoint.x * width, endPoint.y * height);
      ctx.stroke();
    }
  });

  // Draw keypoints
  ctx.fillStyle = "#FF00FF";
  landmarks.forEach((landmark: any) => {
    ctx.beginPath();
    ctx.arc(landmark.x * width, landmark.y * height, 5, 0, 2 * Math.PI);
    ctx.fill();
  });
}
