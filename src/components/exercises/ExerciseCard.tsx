
"use client";

import type { PredefinedExercise } from "@/types";
import { Youtube, Dumbbell, Zap, Target } from "lucide-react";

interface ExerciseCardProps {
  exercise: PredefinedExercise;
}

const difficultyConfig: Record<string, { label: string; color: string; glowClass: string }> = {
  beginner: {
    label: "Beginner",
    color: "bg-emerald-500/15 text-emerald-400 border border-emerald-500/30",
    glowClass: "badge-glow-green",
  },
  intermediate: {
    label: "Intermediate",
    color: "bg-blue-500/15 text-blue-400 border border-blue-500/30",
    glowClass: "badge-glow-blue",
  },
  advanced: {
    label: "Advanced",
    color: "bg-orange-500/15 text-orange-400 border border-orange-500/30",
    glowClass: "badge-glow-orange",
  },
};

export function ExerciseCard({ exercise }: ExerciseCardProps) {
  const difficulty = exercise.difficulty
    ? difficultyConfig[exercise.difficulty] ?? difficultyConfig.beginner
    : null;

  return (
    <div className="glass-card glass-card-hover rounded-2xl overflow-hidden flex flex-col group">
      {/* Media Area */}
      <div className="relative aspect-video overflow-hidden bg-surface-container-high">
        {exercise.youtubeEmbedId ? (
          <iframe
            width="100%"
            height="100%"
            src={`https://www.youtube.com/embed/${exercise.youtubeEmbedId}`}
            title={exercise.name}
            frameBorder="0"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
            allowFullScreen
            loading="lazy"
            className="w-full h-full"
          />
        ) : (
          <div className="relative w-full h-full flex items-center justify-center bg-gradient-to-br from-surface-container-lowest to-surface-container-high">
            {/* Subtle grid pattern */}
            <div
              className="absolute inset-0 opacity-10"
              style={{
                backgroundImage:
                  "linear-gradient(rgba(173,198,255,0.3) 1px, transparent 1px), linear-gradient(90deg, rgba(173,198,255,0.3) 1px, transparent 1px)",
                backgroundSize: "30px 30px",
              }}
            />
            <div className="relative flex flex-col items-center gap-2 opacity-40">
              <Dumbbell className="w-12 h-12 text-primary" />
              <span className="text-xs font-sans text-on-surface-variant uppercase tracking-widest">
                No Preview
              </span>
            </div>
          </div>
        )}

        {/* Difficulty badge overlay */}
        {difficulty && (
          <div className="absolute top-3 right-3">
            <span
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider backdrop-blur-sm ${difficulty.color} ${difficulty.glowClass}`}
            >
              <Zap className="w-3 h-3" />
              {difficulty.label}
            </span>
          </div>
        )}
      </div>

      {/* Content */}
      <div className="flex flex-col flex-1 p-5 gap-3">
        <h3 className="font-outfit font-light text-lg text-on-surface leading-tight group-hover:text-primary transition-colors duration-300">
          {exercise.name}
        </h3>

        {exercise.description && (
          <p className="font-sans text-sm text-on-surface-variant leading-relaxed line-clamp-2 opacity-80">
            {exercise.description}
          </p>
        )}

        {/* Muscle Groups */}
        {exercise.muscleGroups && exercise.muscleGroups.length > 0 && (
          <div className="flex flex-col gap-1.5">
            <div className="flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 text-primary opacity-70" />
              <span className="text-xs font-semibold text-primary uppercase tracking-widest opacity-70">
                Targets
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {exercise.muscleGroups.map((group) => (
                <span
                  key={group}
                  className="px-2 py-0.5 rounded-full text-[11px] bg-primary/10 text-primary border border-primary/20 font-medium capitalize"
                >
                  {group}
                </span>
              ))}
            </div>
          </div>
        )}

        {/* Equipment */}
        {exercise.equipmentNeeded && exercise.equipmentNeeded.length > 0 && (
          <div className="flex flex-wrap gap-1.5 mt-auto pt-2 border-t border-white/5">
            {exercise.equipmentNeeded.map((eq) => (
              <span
                key={eq}
                className="px-2 py-0.5 rounded-full text-[11px] bg-surface-container-high text-on-surface-variant border border-white/10 capitalize"
              >
                {eq}
              </span>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
