
import type { PredefinedExercise } from "@/types";

export const predefinedExercises: PredefinedExercise[] = [
  {
    id: "pushup",
    name: "Push-ups", // Changed from "Push-up"
    muscleGroups: ["Chest", "Shoulders", "Triceps"],
    difficulty: "beginner",
    youtubeEmbedId: "IODxDxX7oi4",
    dataAiHint: "bodyweight exercise"
  },
  {
    id: "squat",
    name: "Bodyweight Squats",
    muscleGroups: ["Quads", "Glutes", "Hamstrings"],
    difficulty: "beginner",
    youtubeEmbedId: "aclHkVg1iSo",
    dataAiHint: "leg workout"
  },
  {
    id: "plank",
    name: "Plank",
    muscleGroups: ["Core", "Abs"],
    difficulty: "beginner",
    youtubeEmbedId: "pD3SlK9zYV0",
    dataAiHint: "core strength"
  },
  {
    id: "pullup",
    name: "Pull-up",
    muscleGroups: ["Back", "Biceps"],
    equipmentNeeded: ["Pull-up bar"],
    difficulty: "intermediate",
    youtubeEmbedId: "eGo4IYlbE5g",
    dataAiHint: "upper body"
  },
  {
    id: "deadlift",
    name: "Barbell Deadlift",
    muscleGroups: ["Back", "Glutes", "Hamstrings", "Quads"],
    equipmentNeeded: ["Barbell", "Weights"],
    difficulty: "advanced",
    youtubeEmbedId: "ytGaGIn3SjE",
    dataAiHint: "strength training"
  },
  {
    id: "benchpress",
    name: "Barbell Bench Press",
    muscleGroups: ["Chest", "Shoulders", "Triceps"],
    equipmentNeeded: ["Barbell", "Weights", "Bench"],
    difficulty: "intermediate",
    youtubeEmbedId: "rT7DgCr-3pg",
    dataAiHint: "chest workout"
  },
  {
    id: "lunges",
    name: "Lunges",
    muscleGroups: ["Quads", "Glutes", "Hamstrings"],
    difficulty: "beginner",
    youtubeEmbedId: "QOVaHwm-Q6U",
    dataAiHint: "leg exercise"
  },
  {
    id: "bicepcurl",
    name: "Dumbbell Bicep Curl",
    muscleGroups: ["Biceps"],
    equipmentNeeded: ["Dumbbells"],
    difficulty: "beginner",
    youtubeEmbedId: "ykJmrZ5v0Oo",
    dataAiHint: "arm workout"
  }
];
