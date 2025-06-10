
import type { PredefinedExercise } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Youtube } from "lucide-react";

interface ExerciseCardProps {
  exercise: PredefinedExercise;
}

export function ExerciseCard({ exercise }: ExerciseCardProps) {
  return (
    <Card className="overflow-hidden transition-all hover:shadow-lg">
      <CardHeader>
        <CardTitle className="text-xl">{exercise.name}</CardTitle>
        {exercise.description && (
          <CardDescription>{exercise.description}</CardDescription>
        )}
      </CardHeader>
      <CardContent>
        {exercise.youtubeEmbedId && (
          <div className="aspect-video mb-4 rounded-md overflow-hidden border">
            <iframe
              width="100%"
              height="100%"
              src={`https://www.youtube.com/embed/${exercise.youtubeEmbedId}`}
              title={exercise.name}
              frameBorder="0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              loading="lazy"
            ></iframe>
          </div>
        )}
        {!exercise.youtubeEmbedId && (
           <div className="aspect-video mb-4 rounded-md overflow-hidden border bg-muted flex items-center justify-center">
            {/* Using a placeholder image with data-ai-hint */}
            <img 
              src={`https://placehold.co/560x315.png`} 
              alt={`${exercise.name} placeholder`} 
              className="w-full h-full object-cover"
              data-ai-hint={exercise.dataAiHint || "fitness exercise"}
            />
             {/* Fallback icon if image fails to load, though placehold.co is reliable */}
            {/* <Youtube className="w-16 h-16 text-muted-foreground" /> */}
          </div>
        )}
        <div className="space-y-2 text-sm">
          {exercise.muscleGroups && exercise.muscleGroups.length > 0 && (
            <div>
              <span className="font-semibold">Muscle Groups: </span>
              {exercise.muscleGroups.map(group => <Badge key={group} variant="secondary" className="mr-1 mb-1">{group}</Badge>)}
            </div>
          )}
          {exercise.equipmentNeeded && exercise.equipmentNeeded.length > 0 && (
            <div>
              <span className="font-semibold">Equipment: </span>
              {exercise.equipmentNeeded.map(eq => <Badge key={eq} variant="outline" className="mr-1 mb-1">{eq}</Badge>)}
            </div>
          )}
          {exercise.difficulty && (
             <div>
              <span className="font-semibold">Difficulty: </span>
              <Badge variant={
                exercise.difficulty === "beginner" ? "default" :
                exercise.difficulty === "intermediate" ? "secondary" : "destructive" 
              } className="capitalize">{exercise.difficulty}</Badge>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  );
}
