
"use client";

import { useState } from "react";
import { predefinedExercises } from "@/data/exercises";
import { ExerciseCard } from "./ExerciseCard";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { PredefinedExercise } from "@/types";

const muscleGroups = Array.from(new Set(predefinedExercises.flatMap(ex => ex.muscleGroups))).sort();
const difficulties = Array.from(new Set(predefinedExercises.map(ex => ex.difficulty).filter(Boolean))) as ("beginner" | "intermediate" | "advanced")[];


export function ExerciseListClient() {
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedMuscleGroup, setSelectedMuscleGroup] = useState<string | "all">("all");
  const [selectedDifficulty, setSelectedDifficulty] = useState<string | "all">("all");

  const filteredExercises = predefinedExercises.filter((exercise) => {
    const nameMatch = exercise.name.toLowerCase().includes(searchTerm.toLowerCase());
    const muscleGroupMatch = selectedMuscleGroup === "all" || exercise.muscleGroups.includes(selectedMuscleGroup);
    const difficultyMatch = selectedDifficulty === "all" || exercise.difficulty === selectedDifficulty;
    return nameMatch && muscleGroupMatch && difficultyMatch;
  });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 border rounded-lg bg-card shadow-sm">
        <Input
          placeholder="Search exercises..."
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          className="md:col-span-1"
        />
        <Select value={selectedMuscleGroup} onValueChange={setSelectedMuscleGroup}>
          <SelectTrigger>
            <SelectValue placeholder="Filter by muscle group" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Muscle Groups</SelectItem>
            {muscleGroups.map(group => (
              <SelectItem key={group} value={group}>{group}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedDifficulty} onValueChange={setSelectedDifficulty}>
          <SelectTrigger>
            <SelectValue placeholder="Filter by difficulty" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Difficulties</SelectItem>
            {difficulties.map(diff => (
              <SelectItem key={diff} value={diff} className="capitalize">{diff}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {filteredExercises.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredExercises.map((exercise) => (
            <ExerciseCard key={exercise.id} exercise={exercise} />
          ))}
        </div>
      ) : (
        <div className="text-center text-muted-foreground py-12">
            <p className="text-xl">No exercises found matching your criteria.</p>
            <p>Try adjusting your search or filters.</p>
        </div>
      )}
    </div>
  );
}
