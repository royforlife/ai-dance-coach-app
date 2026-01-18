import React, { useState } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Youtube, Link as LinkIcon, AlertCircle, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

interface YouTubeInputProps {
  onUrlSubmit: (embedUrl: string, videoId: string) => void;
  onCancel: () => void;
}

export function YouTubeInput({ onUrlSubmit, onCancel }: YouTubeInputProps) {
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [isValid, setIsValid] = useState(false);
  const [loading, setLoading] = useState(false);

  const parseUrlMutation = trpc.youtube.parseUrl.useMutation();

  const validateUrl = (input: string) => {
    setUrl(input);
    if (!input) {
      setError("");
      setIsValid(false);
      return;
    }

    // 简单的 YouTube URL 验证正则
    const regExp = /^(?:https?:\/\/)?(?:www\.)?(?:youtube\.com\/(?:[^\/\n\s]+\/\S+\/|(?:v|e(?:mbed)?)\/|\S*?[?&]v=)|youtu\.be\/)([a-zA-Z0-9_-]{11})/;
    
    if (regExp.test(input)) {
      setError("");
      setIsValid(true);
    } else {
      setError("Invalid YouTube URL");
      setIsValid(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isValid) return;

    setLoading(true);
    setError("");

    try {
      const result = await parseUrlMutation.mutateAsync({ url });
      toast.success("YouTube video loaded!");
      onUrlSubmit(result.embedUrl, result.videoId);
    } catch (err: any) {
      setError(err.message || "Failed to load YouTube video");
      toast.error("Failed to load video");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card className="p-6 bg-slate-950/90 border-slate-800 backdrop-blur-xl max-w-md w-full mx-auto shadow-2xl">
      <div className="flex items-center space-x-3 mb-6">
        <div className="p-3 bg-red-600/20 rounded-full">
          <Youtube className="w-6 h-6 text-red-500" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-white">Import from YouTube</h3>
          <p className="text-sm text-slate-400">Paste a dance video link to start</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="relative">
          <LinkIcon className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
          <Input
            value={url}
            onChange={(e) => validateUrl(e.target.value)}
            placeholder="https://www.youtube.com/watch?v=..."
            className={cn(
              "pl-10 bg-slate-900 border-slate-700 text-white placeholder:text-slate-600 focus:ring-2 transition-all",
              error ? "border-red-500 focus:ring-red-500/20" : "focus:ring-cyan-500/20 focus:border-cyan-500",
              isValid && "border-green-500 focus:ring-green-500/20"
            )}
          />
          {isValid && (
            <CheckCircle2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-green-500" />
          )}
        </div>

        {error && (
          <div className="flex items-center space-x-2 text-red-400 text-sm animate-in fade-in slide-in-from-top-1">
            <AlertCircle className="w-4 h-4" />
            <span>{error}</span>
          </div>
        )}

        <div className="flex space-x-3 pt-2">
          <Button
            type="button"
            variant="outline"
            onClick={onCancel}
            className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white"
          >
            Cancel
          </Button>
          <Button
            type="submit"
            disabled={!isValid || loading}
            className={cn(
              "flex-1 transition-all",
              isValid && !loading
                ? "bg-red-600 hover:bg-red-700 text-white shadow-[0_0_15px_rgba(220,38,38,0.4)]"
                : "bg-slate-800 text-slate-500 cursor-not-allowed"
            )}
          >
            {loading ? "Loading..." : "Load Video"}
          </Button>
        </div>
      </form>

      <div className="mt-6 pt-4 border-t border-slate-800">
        <p className="text-xs text-slate-500 mb-2">Try these examples:</p>
        <div className="space-y-2">
          <button
            type="button"
            onClick={() => validateUrl("https://www.youtube.com/watch?v=gdZLi9oWNZg")}
            className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline block truncate w-full text-left"
          >
            BTS (방탄소년단) 'Dynamite' Official MV
          </button>
          <button
            type="button"
            onClick={() => validateUrl("https://www.youtube.com/watch?v=2S24-y0Ij3Y")}
            className="text-xs text-cyan-400 hover:text-cyan-300 hover:underline block truncate w-full text-left"
          >
            BLACKPINK - 'Kill This Love' DANCE PRACTICE VIDEO
          </button>
        </div>
      </div>
    </Card>
  );
}
