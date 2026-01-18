import React, { useState } from "react";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Code, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";

const FILES = {
  "poseAnalyzer.ts": `// Core logic for full-body pose analysis
export function analyzePose(userPose, refPose, options) {
  // ... (implementation details)
  // 1. Upper Body Analysis
  // 2. Leg Analysis (if enabled)
  // 3. Score Calculation
}`,
  "ModelSelector.tsx": `// UI component for switching AI models
export function ModelSelector({ selectedModel, onModelChange }) {
  return (
    <div className="grid grid-cols-3 gap-4">
      {/* Upper Body, Full Body, Leg Focus cards */}
    </div>
  );
}`,
  "YouTubeInput.tsx": `// Component for handling YouTube URLs
export function YouTubeInput({ onUrlSubmit }) {
  const validateUrl = (url) => {
    // Regex validation for YouTube links
  };
  // ...
}`,
  "LearningMode.tsx": `// Page for step-by-step dance learning
export default function LearningMode() {
  // State for segments, progress, scores
  return (
    // Layout with progress bars and segment list
  );
}`,
};

export function CodeViewer() {
  const [isOpen, setIsOpen] = useState(true);
  const [copied, setCopied] = useState(false);

  const handleCopy = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (!isOpen) {
    return (
      <Button
        className="fixed right-4 bottom-4 z-50 rounded-full w-12 h-12 shadow-2xl bg-slate-900 border border-slate-700"
        onClick={() => setIsOpen(true)}
      >
        <Code className="w-6 h-6 text-cyan-400" />
      </Button>
    );
  }

  return (
    <div className="fixed right-0 top-0 bottom-0 w-[400px] bg-slate-950 border-l border-slate-800 z-50 shadow-2xl flex flex-col transition-transform duration-300">
      <div className="p-4 border-b border-slate-800 flex items-center justify-between bg-slate-900/50 backdrop-blur">
        <div className="flex items-center space-x-2">
          <Code className="w-5 h-5 text-cyan-400" />
          <h3 className="font-bold text-slate-200">Source Code</h3>
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setIsOpen(false)}
          className="text-slate-400 hover:text-white"
        >
          Close
        </Button>
      </div>

      <Tabs defaultValue="poseAnalyzer.ts" className="flex-1 flex flex-col overflow-hidden">
        <div className="px-4 pt-2 bg-slate-900/30">
          <TabsList className="bg-slate-900 border border-slate-800 w-full justify-start overflow-x-auto">
            {Object.keys(FILES).map((fileName) => (
              <TabsTrigger
                key={fileName}
                value={fileName}
                className="data-[state=active]:bg-cyan-950 data-[state=active]:text-cyan-400 text-xs"
              >
                {fileName}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {Object.entries(FILES).map(([fileName, code]) => (
          <TabsContent key={fileName} value={fileName} className="flex-1 p-0 m-0 overflow-hidden relative group">
            <Button
              size="icon"
              variant="ghost"
              className="absolute right-4 top-4 z-10 bg-slate-800/50 hover:bg-slate-700 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={() => handleCopy(code)}
            >
              {copied ? <Check className="w-4 h-4 text-green-400" /> : <Copy className="w-4 h-4 text-slate-400" />}
            </Button>
            <ScrollArea className="h-full w-full p-4">
              <pre className="text-xs font-mono text-slate-300 leading-relaxed">
                <code>{code}</code>
              </pre>
            </ScrollArea>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
