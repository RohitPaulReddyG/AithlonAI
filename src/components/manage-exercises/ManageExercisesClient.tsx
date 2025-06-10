
"use client";

import { useState } from "react";
import { useAppContext } from "@/context/AppContext";
import type { UserExercise } from "@/types";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { AddExerciseForm } from "./AddExerciseForm";
import { PlusCircle, Edit2, Trash2, Youtube, Info, ListPlus } from "lucide-react"; // Added ListPlus
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip"

export function ManageExercisesClient() {
  const { userExercises, isLoading } = useAppContext();
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  // Placeholder for future edit/delete functionality
  // const [editingExercise, setEditingExercise] = useState<UserExercise | null>(null);

  return (
    <div className="space-y-6">
      <Card className="shadow-lg">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-3xl font-bold tracking-tight">My Custom Exercises</CardTitle>
            <CardDescription>View, add, and manage your personalized exercises.</CardDescription>
          </div>
          <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
            <DialogTrigger asChild>
              <Button size="lg" className="text-base py-3 px-6">
                <PlusCircle className="mr-2 h-5 w-5" /> Add New Exercise
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle className="text-2xl">Add Custom Exercise</DialogTitle>
                <DialogDescription>
                  Fill in the details for your new exercise. Click save when you&apos;re done.
                </DialogDescription>
              </DialogHeader>
              <AddExerciseForm onFormSubmit={() => setIsAddDialogOpen(false)} />
            </DialogContent>
          </Dialog>
        </CardHeader>
        <CardContent>
          {isLoading && <p>Loading your exercises...</p>}
          {!isLoading && userExercises.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              <ListPlus className="mx-auto h-16 w-16 opacity-50 mb-4" />
              <p className="text-xl">No custom exercises yet.</p>
              <p>Click &quot;Add New Exercise&quot; to get started!</p>
            </div>
          )}
          {!isLoading && userExercises.length > 0 && (
            <ScrollArea className="h-[500px] pr-4">
              <div className="space-y-4">
                {userExercises.map((exercise) => (
                  <Card key={exercise.id} className="bg-secondary/20 hover:shadow-md transition-shadow">
                    <CardHeader>
                      <CardTitle className="flex justify-between items-center">
                        <span className="text-xl">{exercise.name}</span>
                        {/* Placeholder for future edit/delete buttons 
                        <div className="space-x-2">
                          <Button variant="ghost" size="icon" onClick={() => setEditingExercise(exercise)}>
                            <Edit2 className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => console.log('Delete', exercise.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </div>
                        */}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm">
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
                      {exercise.notes && (
                         <TooltipProvider>
                            <Tooltip>
                                <TooltipTrigger asChild>
                                    <p className="flex items-start">
                                        <Info className="h-4 w-4 mr-2 mt-0.5 text-primary flex-shrink-0" />
                                        <span className="font-semibold mr-1">Notes:</span> 
                                        <span className="truncate hover:whitespace-normal transition-all">{exercise.notes}</span>
                                    </p>
                                </TooltipTrigger>
                                <TooltipContent className="max-w-xs">
                                    <p className="whitespace-pre-wrap">{exercise.notes}</p>
                                </TooltipContent>
                            </Tooltip>
                        </TooltipProvider>
                      )}
                      {exercise.youtubeEmbedId && (
                        <div className="mt-2">
                            <a 
                                href={`https://www.youtube.com/watch?v=${exercise.youtubeEmbedId}`} 
                                target="_blank" 
                                rel="noopener noreferrer"
                                className="inline-flex items-center text-primary hover:underline"
                            >
                                <Youtube className="h-4 w-4 mr-1.5" /> Watch Video
                            </a>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </ScrollArea>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
