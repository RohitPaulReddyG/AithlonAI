
"use client";

import { useState, useMemo } from "react";
import { predefinedExercises } from "@/data/exercises";
import { ExerciseCard } from "./ExerciseCard";
import type { PredefinedExercise } from "@/types";
import { Search, SlidersHorizontal, X, BookOpenText } from "lucide-react";

const muscleGroups = Array.from(
  new Set(predefinedExercises.flatMap((ex) => ex.muscleGroups))
).sort();

const difficulties = Array.from(
  new Set(
    predefinedExercises
      .map((ex) => ex.difficulty)
      .filter(Boolean)
  )
) as ("beginner" | "intermediate" | "advanced")[];

const difficultyOrder: Record<string, number> = {
  beginner: 0,
  intermediate: 1,
  advanced: 2,
};

export function ExerciseListClient() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string>("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string>("all");
  const [showFilters, setShowFilters] = useState(false);

  const filteredExercises = useMemo(() => {
    return predefinedExercises.filter((exercise) => {
      const nameMatch = exercise.name
        .toLowerCase()
        .includes(searchTerm.toLowerCase());
      const muscleGroupMatch =
        selectedMuscleGroup === "all" ||
        exercise.muscleGroups.includes(selectedMuscleGroup);
      const difficultyMatch =
        selectedDifficulty === "all" ||
        exercise.difficulty === selectedDifficulty;
      return nameMatch && muscleGroupMatch && difficultyMatch;
    });
  }, [searchTerm, selectedMuscleGroup, selectedDifficulty]);

  const hasActiveFilters =
    selectedMuscleGroup !== "all" || selectedDifficulty !== "all";

  const clearFilters = () => {
    setSelectedMuscleGroup("all");
    setSelectedDifficulty("all");
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-2">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30">
            <BookOpenText className="h-4 w-4 text-primary" />
          </div>
          <div>
            <h2 className="font-outfit font-light text-2xl text-on-surface glow-silver">
              Exercise Library
            </h2>
            <p className="font-sans text-sm text-on-surface-variant opacity-70">
              {filteredExercises.length} exercise
              {filteredExercises.length !== 1 ? "s" : ""} available
            </p>
          </div>
        </div>
      </div>

      {/* Search & Filter Bar */}
      <div className="glass-panel rounded-2xl p-4 space-y-3">
        {/* Search Row */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-on-surface-variant opacity-50" />
            <input
              type="text"
              placeholder="Search exercises..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-surface-container-high border border-white/10 text-sm text-on-surface placeholder:text-on-surface-variant/50 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all duration-200"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant/50 hover:text-on-surface transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <button
            onClick={() => setShowFilters(!showFilters)}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-medium transition-all duration-200 border ${
              showFilters || hasActiveFilters
                ? "bg-primary/15 border-primary/40 text-primary"
                : "bg-surface-container-high border-white/10 text-on-surface-variant hover:border-primary/30 hover:text-primary"
            }`}
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span className="hidden sm:inline">Filters</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 rounded-full bg-primary" />
            )}
          </button>
        </div>

        {/* Filter Dropdowns (expandable) */}
        {showFilters && (
          <div className="flex flex-col sm:flex-row gap-3 pt-1 border-t border-white/5">
            <div className="flex-1">
              <label className="text-xs text-on-surface-variant/60 uppercase tracking-wider font-semibold mb-1.5 block">
                Muscle Group
              </label>
              <select
                value={selectedMuscleGroup}
                onChange={(e) => setSelectedMuscleGroup(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-white/10 text-sm text-on-surface focus:outline-none focus:border-primary/50 transition-all duration-200 capitalize"
              >
                <option value="all">All Muscle Groups</option>
                {muscleGroups.map((group) => (
                  <option key={group} value={group} className="capitalize">
                    {group}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex-1">
              <label className="text-xs text-on-surface-variant/60 uppercase tracking-wider font-semibold mb-1.5 block">
                Difficulty
              </label>
              <select
                value={selectedDifficulty}
                onChange={(e) => setSelectedDifficulty(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-surface-container-high border border-white/10 text-sm text-on-surface focus:outline-none focus:border-primary/50 transition-all duration-200"
              >
                <option value="all">All Difficulties</option>
                {[...difficulties]
                  .sort((a, b) => difficultyOrder[a] - difficultyOrder[b])
                  .map((diff) => (
                    <option key={diff} value={diff} className="capitalize">
                      {diff.charAt(0).toUpperCase() + diff.slice(1)}
                    </option>
                  ))}
              </select>
            </div>
            {hasActiveFilters && (
              <div className="flex items-end">
                <button
                  onClick={clearFilters}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-xl text-sm text-on-surface-variant hover:text-destructive border border-white/10 hover:border-destructive/30 transition-all duration-200"
                >
                  <X className="w-4 h-4" />
                  Clear
                </button>
              </div>
            )}
          </div>
        )}

        {/* Active filter chips */}
        {hasActiveFilters && (
          <div className="flex flex-wrap gap-2 pt-1">
            {selectedMuscleGroup !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/25 capitalize">
                {selectedMuscleGroup}
                <button
                  onClick={() => setSelectedMuscleGroup("all")}
                  className="hover:text-primary/60 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
            {selectedDifficulty !== "all" && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs bg-primary/10 text-primary border border-primary/25 capitalize">
                {selectedDifficulty}
                <button
                  onClick={() => setSelectedDifficulty("all")}
                  className="hover:text-primary/60 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Exercise Grid */}
      {filteredExercises.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredExercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          ))}
        </div>
      ) : (
        <div className="glass-card rounded-2xl text-center py-20 px-6">
          <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-4 border border-primary/20">
            <Search className="w-8 h-8 text-primary opacity-50" />
          </div>
          <p className="font-outfit font-light text-xl text-on-surface mb-2">
            No exercises found
          </p>
          <p className="text-sm text-on-surface-variant opacity-70 mb-4">
            Try adjusting your search or clearing filters.
          </p>
          {hasActiveFilters && (
            <button
              onClick={clearFilters}
              className="px-5 py-2 rounded-xl text-sm bg-primary/10 text-primary border border-primary/25 hover:bg-primary/20 transition-all duration-200"
            >
              Clear Filters
            </button>
          )}
        </div>
      )}
    </div>
  );
}
