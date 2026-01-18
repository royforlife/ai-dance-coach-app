import { useAuth } from "@/_core/hooks/useAuth";
import { Button } from "@/components/ui/button";
import { ModelSelector, type PoseModel } from "@/components/ModelSelector";
import { YouTubeInput } from "@/components/YouTubeInput";
import { VideoUpload } from "@/components/VideoUpload";
import { VideoAnalysis } from "@/components/VideoAnalysis";
import { CodeViewer } from "@/components/CodeViewer";
import { useLocation } from "wouter";
import { useState } from "react";
import { Loader2 } from "lucide-react";
import { getLoginUrl } from "@/const";
import { Streamdown } from 'streamdown';

/**
 * All content in this page are only for example, replace with your own feature implementation
 * When building pages, remember your instructions in Frontend Workflow, Frontend Best Practices, Design Guide and Common Pitfalls
 */
export default function Home() {
  const { user, loading, isAuthenticated } = useAuth();
  const [location, setLocation] = useLocation();
  const [selectedModel, setSelectedModel] = useState<PoseModel>("full_body");
  const [showYouTubeInput, setShowYouTubeInput] = useState(false);
  const [showVideoUpload, setShowVideoUpload] = useState(false);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [videoType, setVideoType] = useState<"youtube" | "upload" | null>(null);
  // If theme is switchable in App.tsx, we can implement theme toggling like this:
  // const { theme, toggleTheme } = useTheme();

  return (
    <div className="min-h-screen bg-black text-white relative overflow-hidden font-sans selection:bg-cyan-500/30">
      {/* Background */}
      <div 
        className="absolute inset-0 z-0 opacity-40 bg-cover bg-center transition-opacity duration-1000"
        style={{ backgroundImage: "url('/images/hero-bg.jpg')" }}
      />
      <div className="absolute inset-0 z-0 bg-gradient-to-b from-black/30 via-black/60 to-black" />

      {/* Grid Overlay */}
      <div className="absolute inset-0 z-0 bg-[url('/grid.svg')] opacity-20" />

      <main className="relative z-10 container mx-auto px-4 py-8 flex flex-col min-h-screen">
        {/* Header */}
        <header className="flex items-center justify-between mb-12">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center border border-cyan-500/50 shadow-[0_0_15px_rgba(6,182,212,0.3)]">
              <div className="w-6 h-6 bg-cyan-400 rounded-full animate-pulse" />
            </div>
            <h1 className="text-2xl font-bold tracking-tighter">
              AI <span className="text-cyan-400">DANCE</span> COACH
            </h1>
          </div>
          <nav className="hidden md:flex items-center space-x-8 text-sm font-medium text-slate-400">
            <button className="text-white hover:text-cyan-400 transition-colors">Practice</button>
            <button onClick={() => setLocation("/learning")} className="hover:text-cyan-400 transition-colors">Learning Mode</button>
            <button className="hover:text-cyan-400 transition-colors">Community</button>
            {isAuthenticated && user ? (
              <div className="flex items-center space-x-3">
                <div className="text-right">
                  <div className="text-sm font-medium text-white">{user.name || user.email}</div>
                  <div className="text-xs text-slate-500">{user.role}</div>
                </div>
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-cyan-400 to-purple-500 flex items-center justify-center text-white font-bold">
                  {(user.name || user.email || "U").charAt(0).toUpperCase()}
                </div>
              </div>
            ) : (
              <Button 
                variant="outline" 
                className="border-cyan-500/50 text-cyan-400 hover:bg-cyan-950"
                onClick={() => window.location.href = getLoginUrl()}
              >
                Sign In
              </Button>
            )}
          </nav>
        </header>

        {/* Main Content */}
        <div className="flex-1 flex flex-col items-center justify-center max-w-4xl mx-auto w-full">
          {!videoUrl ? (
            <div className="text-center space-y-8 animate-in fade-in slide-in-from-bottom-8 duration-700">
              <h2 className="text-5xl md:text-7xl font-bold tracking-tighter leading-tight">
                MASTER YOUR <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-purple-500 to-pink-500 animate-gradient-x">
                  MOVES
                </span>
              </h2>
              <p className="text-xl text-slate-400 max-w-2xl mx-auto">
                Real-time AI analysis for full-body dance training. 
                Upload a video or paste a YouTube link to start.
              </p>

              <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-4">
                <Button 
                  size="lg" 
                  className="w-full sm:w-auto h-14 px-8 text-lg bg-cyan-600 hover:bg-cyan-500 text-white shadow-[0_0_20px_rgba(8,145,178,0.4)] transition-all hover:scale-105"
                  onClick={() => setShowVideoUpload(true)}
                >
                  Upload Video
                </Button>
                <Button 
                  size="lg" 
                  variant="outline" 
                  className="w-full sm:w-auto h-14 px-8 text-lg border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white transition-all"
                  onClick={() => setShowYouTubeInput(true)}
                >
                  Paste YouTube URL
                </Button>
              </div>

              {/* Model Selector Preview */}
              <div className="mt-12 text-left bg-slate-950/50 p-6 rounded-2xl border border-slate-800 backdrop-blur-sm">
                <p className="text-sm text-slate-500 mb-4 uppercase tracking-wider font-bold">Select AI Model</p>
                <ModelSelector 
                  selectedModel={selectedModel} 
                  onModelChange={setSelectedModel} 
                  isDetecting={false} 
                />
              </div>
            </div>
          ) : (
            <div className="w-full space-y-6">
              <div className="w-full aspect-video bg-black rounded-2xl border border-slate-800 relative overflow-hidden shadow-2xl">
                {videoType === "youtube" && videoUrl ? (
                  <iframe
                    src={videoUrl}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <p className="text-slate-500">Video Player: {videoUrl}</p>
                  </div>
                )}
              </div>

              {/* AI Analysis Section */}
              {isAuthenticated && videoUrl && videoType && (
                <VideoAnalysis videoUrl={videoUrl} videoType={videoType} />
              )}

              <Button
                variant="outline"
                onClick={() => {
                  setVideoUrl(null);
                  setVideoType(null);
                }}
                className="border-slate-700 text-slate-300 hover:bg-slate-800"
              >
                Load Another Video
              </Button>
            </div>
          )}
        </div>

        {/* YouTube Input Modal Overlay */}
        {showYouTubeInput && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <YouTubeInput 
              onUrlSubmit={(embedUrl, videoId) => {
                // Navigate to practice page with video info
                setLocation(`/practice?videoUrl=${encodeURIComponent(embedUrl)}&videoType=youtube`);
              }}
              onCancel={() => setShowYouTubeInput(false)}
            />
          </div>
        )}

        {/* Video Upload Modal Overlay */}
        {showVideoUpload && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <VideoUpload 
              onSuccess={(url) => {
                // Navigate to practice page with video info
                setLocation(`/practice?videoUrl=${encodeURIComponent(url)}&videoType=upload`);
              }}
              onCancel={() => setShowVideoUpload(false)}
            />
          </div>
        )}
      </main>

      {/* Code Viewer Side Panel */}
      <CodeViewer />
    </div>
  );
}
