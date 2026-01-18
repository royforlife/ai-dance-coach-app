import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Sparkles, Loader2, AlertCircle } from "lucide-react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Streamdown } from "streamdown";

interface VideoAnalysisProps {
  videoUrl: string;
  videoType: "youtube" | "upload";
}

export function VideoAnalysis({ videoUrl, videoType }: VideoAnalysisProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [error, setError] = useState("");

  const analyzeMutation = trpc.analysis.analyzeVideo.useMutation();

  const handleAnalyze = async () => {
    setAnalyzing(true);
    setError("");
    setAnalysis(null);

    try {
      const result = await analyzeMutation.mutateAsync({
        videoUrl: videoType === "youtube" ? videoUrl : undefined,
        videoPath: videoType === "upload" ? videoUrl : undefined,
      });

      setAnalysis(result.analysis);
      toast.success("Analysis complete!");
    } catch (err: any) {
      setError(err.message || "Analysis failed");
      toast.error("Analysis failed");
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <Card className="p-6 bg-slate-950/80 border-slate-800 backdrop-blur-sm">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-3">
          <div className="p-2 bg-purple-600/20 rounded-full">
            <Sparkles className="w-5 h-5 text-purple-400" />
          </div>
          <h3 className="text-lg font-bold text-white">AI Dance Analysis</h3>
        </div>
        <Button
          onClick={handleAnalyze}
          disabled={analyzing}
          className="bg-purple-600 hover:bg-purple-700 text-white shadow-[0_0_15px_rgba(147,51,234,0.4)]"
        >
          {analyzing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Analyzing...
            </>
          ) : (
            <>
              <Sparkles className="w-4 h-4 mr-2" />
              Analyze Video
            </>
          )}
        </Button>
      </div>

      {error && (
        <div className="flex items-center space-x-2 text-red-400 text-sm mb-4">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {analysis && (
        <div className="mt-4 p-4 bg-slate-900/50 rounded-lg border border-slate-700">
          <Streamdown>{analysis}</Streamdown>
        </div>
      )}

      {!analysis && !analyzing && !error && (
        <p className="text-slate-400 text-sm">
          Click "Analyze Video" to get AI-powered feedback on dance technique, form, and execution.
        </p>
      )}
    </Card>
  );
}
