
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useAppContext } from "@/context/AppContext";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { generateTrainingPersona } from "@/ai/flows/generate-training-persona";
import type { UserProfile } from "@/types";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Loader2 } from "lucide-react";
import { useEffect } from "react";

const onboardingFormSchema = z.object({
  age: z.coerce.number().min(12, "Must be at least 12 years old").max(100, "Age seems too high"),
  gender: z.enum(["male", "female", "other"], { required_error: "Gender is required." }),
  weight: z.coerce.number().min(30, "Weight must be at least 30kg").max(300, "Weight seems too high"),
  height: z.coerce.number().min(100, "Height must be at least 100cm").max(250, "Height seems too high"),
  goals: z.string().min(3, "Please describe your fitness goals."),
  equipmentAccess: z.enum(["home", "gym"], { required_error: "Equipment access is required." }),
  injuriesOrRestrictions: z.string().optional(),
  pastTrainingExperience: z.enum(["beginner", "intermediate", "advanced"], { required_error: "Training experience is required." }),
});

type OnboardingFormValues = z.infer<typeof onboardingFormSchema>;

export function OnboardingForm() {
  const { setUserProfile, userProfile, isLoading, setIsLoading, currentUser } = useAppContext();
  const router = useRouter(); // Keep router for potential future use if needed, but not for this redirect
  const { toast } = useToast();

  const form = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
    // Default values will be populated by useEffect if userProfile exists
  });

  useEffect(() => {
    if (userProfile) {
      form.reset({
        age: userProfile.age,
        gender: userProfile.gender as "male" | "female" | "other",
        weight: userProfile.weight,
        height: userProfile.height,
        goals: userProfile.goals,
        equipmentAccess: userProfile.equipmentAccess,
        injuriesOrRestrictions: userProfile.injuriesOrRestrictions || "",
        pastTrainingExperience: userProfile.pastTrainingExperience,
      });
    } else {
       form.reset({ 
        age: undefined,
        gender: undefined,
        weight: undefined,
        height: undefined,
        goals: "",
        equipmentAccess: undefined,
        injuriesOrRestrictions: "",
        pastTrainingExperience: undefined,
      });
    }
  }, [userProfile, form]);


  async function onSubmit(data: OnboardingFormValues) {
    if (!currentUser) {
      toast({ title: "Error", description: "You must be logged in.", variant: "destructive" });
      router.push("/login"); // This redirect is fine as it's an exceptional case
      return;
    }
    setIsLoading(true);
    try {
      const personaInput = {
        age: data.age,
        gender: data.gender,
        weight: data.weight,
        height: data.height,
        goals: data.goals,
        equipmentAccess: data.equipmentAccess,
        injuriesOrRestrictions: data.injuriesOrRestrictions || "None",
        pastTrainingExperience: data.pastTrainingExperience,
      };
      
      const personaResult = await generateTrainingPersona(personaInput);
      const newProfile: UserProfile = { 
        id: currentUser.uid,
        age: data.age,
        gender: data.gender,
        weight: data.weight,
        height: data.height,
        goals: data.goals,
        equipmentAccess: data.equipmentAccess,
        injuriesOrRestrictions: data.injuriesOrRestrictions || "",
        pastTrainingExperience: data.pastTrainingExperience,
        trainingPersona: personaResult.persona 
      };
      
      await setUserProfile(newProfile); 

      toast({
        title: userProfile ? "Profile Updated!" : "Profile Saved!",
        description: userProfile 
          ? "Your training persona and profile have been updated."
          : "Your training persona has been generated. Welcome to Aithlon AI Gym!",
      });
      // router.push("/dashboard"); // REMOVED: Let OnboardingPage's useEffect handle this based on isOnboarded state.
    } catch (error) {
      console.error("Onboarding error:", error);
      toast({
        title: "Error",
        description: "Could not save profile or generate persona. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <Card className="w-full max-w-2xl mx-auto shadow-xl">
      <CardHeader>
        <CardTitle className="text-2xl">
          {userProfile ? "Update Your Profile" : "Welcome to Aithlon AI Gym!"}
        </CardTitle>
        <CardDescription>
          {userProfile 
            ? "Keep your information up to date for the best experience." 
            : "Tell us about yourself to personalize your fitness journey."}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="age"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Age</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Your age" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="gender"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Gender</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your gender" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="male">Male</SelectItem>
                        <SelectItem value="female">Female</SelectItem>
                        <SelectItem value="other">Other</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="weight"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Weight (kg)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Your weight in kg" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="height"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Height (cm)</FormLabel>
                    <FormControl>
                      <Input type="number" placeholder="Your height in cm" {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="goals"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fitness Goals</FormLabel>
                  <FormControl>
                    <Textarea placeholder="e.g., fat loss, muscle gain, improve strength for deadlifts" {...field} />
                  </FormControl>
                  <FormDescription>
                    Be specific about what you want to achieve.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <FormField
                control={form.control}
                name="equipmentAccess"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormLabel>Equipment Access</FormLabel>
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        value={field.value}
                        className="flex space-x-4"
                      >
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="home" />
                          </FormControl>
                          <FormLabel className="font-normal">Home</FormLabel>
                        </FormItem>
                        <FormItem className="flex items-center space-x-2 space-y-0">
                          <FormControl>
                            <RadioGroupItem value="gym" />
                          </FormControl>
                          <FormLabel className="font-normal">Gym</FormLabel>
                        </FormItem>
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="pastTrainingExperience"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Past Training Experience</FormLabel>
                    <Select onValueChange={field.onChange} value={field.value}>
                      <FormControl>
                        <SelectTrigger>
                          <SelectValue placeholder="Select your experience level" />
                        </SelectTrigger>
                      </FormControl>
                      <SelectContent>
                        <SelectItem value="beginner">Beginner (less than 6 months)</SelectItem>
                        <SelectItem value="intermediate">Intermediate (6 months - 2 years)</SelectItem>
                        <SelectItem value="advanced">Advanced (more than 2 years)</SelectItem>
                      </SelectContent>
                    </Select>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="injuriesOrRestrictions"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Injuries or Restrictions (Optional)</FormLabel>
                  <FormControl>
                    <Textarea placeholder="e.g., previous knee injury, lower back pain" {...field} value={field.value ?? ''}/>
                  </FormControl>
                  <FormDescription>
                    List any physical limitations we should be aware of.
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />
            
            <Button type="submit" className="w-full text-lg py-6" disabled={isLoading || !currentUser}>
              {isLoading ? <Loader2 className="mr-2 h-5 w-5 animate-spin" /> : null}
              {userProfile ? "Update Profile" : "Complete Onboarding"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
