import React from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import { User, Activity, Footprints } from "lucide-react";

export type PoseModel = "upper_body" | "full_body" | "leg_focus";

interface ModelSelectorProps {
  selectedModel: PoseModel;
  onModelChange: (model: PoseModel) => void;
  isDetecting: boolean;
}

export function ModelSelector({
  selectedModel,
  onModelChange,
  isDetecting,
}: ModelSelectorProps) {
  const models = [
    {
      id: "upper_body",
      name: "Upper Body",
      icon: User,
      description: "Fast, focuses on arms and torso.",
      points: 33,
    },
    {
      id: "full_body",
      name: "Full Body",
      icon: Activity,
      description: "Complete analysis, standard mode.",
      points: 468,
    },
    {
      id: "leg_focus",
      name: "Leg Focus",
      icon: Footprints,
      description: "Specialized for footwork.",
      points: 50,
    },
  ] as const;

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {models.map((model) => {
        const Icon = model.icon;
        const isSelected = selectedModel === model.id;

        return (
          <Card
            key={model.id}
            className={cn(
              "p-4 cursor-pointer transition-all duration-300 border-2 relative overflow-hidden group",
              isSelected
                ? "border-cyan-500 bg-cyan-950/30 shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                : "border-slate-800 bg-slate-950/50 hover:border-slate-600"
            )}
            onClick={() => !isDetecting && onModelChange(model.id)}
          >
            {/* Neon Glow Effect */}
            {isSelected && (
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500/10 to-transparent opacity-50" />
            )}

            <div className="relative z-10 flex items-start space-x-4">
              <div
                className={cn(
                  "p-3 rounded-lg transition-colors",
                  isSelected ? "bg-cyan-500/20 text-cyan-400" : "bg-slate-800 text-slate-400"
                )}
              >
                <Icon className="w-6 h-6" />
              </div>
              <div>
                <h3
                  className={cn(
                    "font-bold text-lg mb-1",
                    isSelected ? "text-cyan-400" : "text-slate-200"
                  )}
                >
                  {model.name}
                </h3>
                <p className="text-xs text-slate-400 mb-2">{model.description}</p>
                <div className="flex items-center space-x-2">
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-800 text-slate-400 border border-slate-700">
                    {model.points} Points
                  </span>
                  {isSelected && (
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 animate-pulse">
                      Active
                    </span>
                  )}
                </div>
              </div>
            </div>
          </Card>
        );
      })}
    </div>
  );
}
