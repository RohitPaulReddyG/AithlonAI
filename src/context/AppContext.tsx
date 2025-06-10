
"use client";

import type { ReactNode } from "react";
import React, { createContext, useContext, useState, useEffect } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import { doc, setDoc, getDoc, collection, addDoc, getDocs, query, orderBy, limit, deleteDoc, writeBatch } from 'firebase/firestore';
import { auth as firebaseAuthService, db as firebaseDbService, firebaseInitializationError as initialFirebaseError } from '@/lib/firebase';
import type { UserProfile, DailyWorkoutPlan, WorkoutLog, PersonalizedAIFeedback, Exercise, UserExercise, UserPRData, SelectedExercisesPayload } from "@/types";
import { useToast } from "@/hooks/use-toast";

interface AppContextType {
  currentUser: FirebaseUser | null;
  userProfile: UserProfile | null;
  setUserProfile: (profile: UserProfile | null) => Promise<void>;
  dailyWorkoutPlan: DailyWorkoutPlan | null;
  setDailyWorkoutPlan: (plan: DailyWorkoutPlan | null) => Promise<void>;
  workoutLogs: WorkoutLog[];
  addWorkoutLog: (log: WorkoutLog) => Promise<void>;
  clearWorkoutLogs: () => Promise<void>;
  aiFeedback: PersonalizedAIFeedback | null;
  setAIFeedback: (feedback: PersonalizedAIFeedback | null) => Promise<void>;
  userExercises: UserExercise[];
  addUserExercise: (exerciseData: Omit<UserExercise, 'id' | 'userId'>) => Promise<void>;
  userPRs: UserPRData;
  isOnboarded: boolean;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
  authLoading: boolean;
  signUpWithEmail: (email: string, pass: string) => Promise<FirebaseUser>;
  signInWithEmail: (email: string, pass: string) => Promise<FirebaseUser>;
  signOutUser: () => Promise<void>;
  appFirebaseInitializationError: Error | null;
  selectedExercisesForLog: SelectedExercisesPayload | null; 
  setSelectedExercisesForLog: (selection: SelectedExercisesPayload | null) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfileState] = useState<UserProfile | null>(null);
  const [dailyWorkoutPlan, setDailyWorkoutPlanState] = useState<DailyWorkoutPlan | null>(null);
  const [workoutLogs, setWorkoutLogsState] = useState<WorkoutLog[]>([]);
  const [aiFeedback, setAIFeedbackState] = useState<PersonalizedAIFeedback | null>(null);
  const [userExercises, setUserExercisesState] = useState<UserExercise[]>([]);
  const [userPRs, setUserPRsState] = useState<UserPRData>({});
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [appFirebaseInitializationError, setAppFirebaseInitializationError] = useState<Error | null>(initialFirebaseError);
  const [selectedExercisesForLog, setSelectedExercisesForLogState] = useState<SelectedExercisesPayload | null>(null);
  const { toast } = useToast();

  const isOnboarded = !!userProfile;

  useEffect(() => {
    if (initialFirebaseError) {
      console.error("AppContext: Firebase initialization failed early.", initialFirebaseError);
      setAuthLoading(false);
      setIsLoading(false); 
      return;
    }

    if (!firebaseAuthService || !firebaseDbService) {
      const serviceError = new Error("Firebase services (auth/db) not available after initial initialization. Operations will fail.");
      console.error("AppContext:", serviceError.message);
      setAppFirebaseInitializationError(serviceError);
      setAuthLoading(false);
      setIsLoading(false);
      return;
    }

    setAuthLoading(true); 
    const unsubscribe = onAuthStateChanged(firebaseAuthService, async (user) => {
      setCurrentUser(user);
      if (user) {
        setAppFirebaseInitializationError(null); 
        setIsLoading(true); 
        try {
          await fetchUserProfile(user.uid); 
          await Promise.all([
            fetchDailyWorkoutPlan(user.uid),
            fetchWorkoutLogs(user.uid),
            fetchAIFeedback(user.uid),
            fetchUserExercises(user.uid),
            fetchUserPRs(user.uid)
          ]);
        } catch (error: any) {
          let specificErrorType = "Unknown error during initial data fetch.";
          if (error.code === 'permission-denied' || error.message?.toLowerCase().includes("permission")) {
            specificErrorType = "Firestore permission denied. Check security rules.";
          } else if (error.code === 'unavailable' || error.message?.toLowerCase().includes("offline")) {
            specificErrorType = "Firestore offline or unavailable. Check network and Firebase status.";
          }
          console.error("Error during initial data fetch for user:", user.uid, error, `Specific type: ${specificErrorType}`);
          setAppFirebaseInitializationError(error.message ? new Error(error.message) : new Error("Failed to fetch initial user data. Client might be offline or permissions denied."));
        } finally {
           setIsLoading(false); 
        }
      } else {
        setUserProfileState(null);
        setDailyWorkoutPlanState(null);
        setWorkoutLogsState([]);
        setAIFeedbackState(null);
        setUserExercisesState([]);
        setUserPRsState({});
        setAppFirebaseInitializationError(null); 
        setIsLoading(false); 
      }
      setAuthLoading(false); 
    });
    return () => unsubscribe();
  }, []);


  const fetchUserProfile = async (uid: string) => {
    if (!firebaseDbService) { throw new Error("Firestore service not available for fetchUserProfile."); }
    const docRef = doc(firebaseDbService, "userProfiles", uid);
    const docSnap = await getDoc(docRef);
    setUserProfileState(docSnap.exists() ? (docSnap.data() as UserProfile) : null);
  };

  const fetchDailyWorkoutPlan = async (uid: string) => {
    if (!firebaseDbService) { throw new Error("Firestore service not available for fetchDailyWorkoutPlan."); }
    const docRef = doc(firebaseDbService, "userDailyWorkoutPlans", uid);
    const docSnap = await getDoc(docRef);
    setDailyWorkoutPlanState(docSnap.exists() ? (docSnap.data() as DailyWorkoutPlan) : null);
  };

  const fetchWorkoutLogs = async (uid: string) => {
    if (!firebaseDbService) { throw new Error("Firestore service not available for fetchWorkoutLogs.");}
    const logsColRef = collection(firebaseDbService, "userWorkoutLogs", uid, "logs");
    const q = query(logsColRef, orderBy("date", "desc"), limit(50));
    const querySnapshot = await getDocs(q);
    const logs = querySnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as WorkoutLog));
    setWorkoutLogsState(logs);
  };

  const fetchAIFeedback = async (uid: string) => {
    if (!firebaseDbService) { throw new Error("Firestore service not available for fetchAIFeedback.");}
    const docRef = doc(firebaseDbService, "userAIFeedback", uid);
    const docSnap = await getDoc(docRef);
    setAIFeedbackState(docSnap.exists() ? (docSnap.data() as PersonalizedAIFeedback) : null);
  };

  const fetchUserExercises = async (uid: string) => {
    if (!firebaseDbService) { throw new Error("Firestore service not available for fetchUserExercises."); }
    const exercisesColRef = collection(firebaseDbService, "users", uid, "customExercises");
    const q = query(exercisesColRef, orderBy("name"));
    const querySnapshot = await getDocs(q);
    const exercises = querySnapshot.docs.map(docSnap => ({ id: docSnap.id, ...docSnap.data() } as UserExercise));
    setUserExercisesState(exercises);
  };

  const fetchUserPRs = async (uid: string) => {
    if (!firebaseDbService) { throw new Error("Firestore service not available for fetchUserPRs."); }
    const docRef = doc(firebaseDbService, "userPRs", uid);
    const docSnap = await getDoc(docRef);
    setUserPRsState(docSnap.exists() ? (docSnap.data() as UserPRData) : {});
  };

  const setUserProfile = async (profile: UserProfile | null) => {
    if (!currentUser || !firebaseDbService) {
        const errorMessage = "User or Firestore not available for setUserProfile.";
        setAppFirebaseInitializationError(new Error(errorMessage));
        toast({ title: "Error", description: errorMessage, variant: "destructive" });
        throw new Error(errorMessage);
    }
    setIsLoading(true);
    try {
      if (profile) {
        await setDoc(doc(firebaseDbService, "userProfiles", currentUser.uid), profile);
        setUserProfileState(profile);
      } else {
        setUserProfileState(null); 
      }
    } catch (error: any) {
      console.error("Error setting user profile to Firestore:", error);
      const specificErrorMsg = error.message || "Failed to save profile to cloud.";
      toast({ title: "Save Error", description: specificErrorMsg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const setDailyWorkoutPlan = async (plan: DailyWorkoutPlan | null) => {
    if (!currentUser || !firebaseDbService) {
        const errorMessage = "User or Firestore not available for setDailyWorkoutPlan.";
        setAppFirebaseInitializationError(new Error(errorMessage));
        toast({ title: "Error", description: errorMessage, variant: "destructive" });
        throw new Error(errorMessage);
    }
    try {
      if (plan) {
        const planDataForFirestore: Partial<DailyWorkoutPlan> = { ...plan };
        if (planDataForFirestore.planImageUrl === undefined) delete planDataForFirestore.planImageUrl;
        if (planDataForFirestore.notes === undefined) delete planDataForFirestore.notes;
        if (planDataForFirestore.warmUp === undefined) delete planDataForFirestore.warmUp;
        if (planDataForFirestore.coolDown === undefined) delete planDataForFirestore.coolDown;
        
        await setDoc(doc(firebaseDbService, "userDailyWorkoutPlans", currentUser.uid), planDataForFirestore);
        setDailyWorkoutPlanState(plan); 
      } else {
        await deleteDoc(doc(firebaseDbService, "userDailyWorkoutPlans", currentUser.uid));
        setDailyWorkoutPlanState(null);
      }
    } catch (error: any) {
      console.error("Error setting/deleting daily workout plan in Firestore:", error);
      const specificErrorMsg = error.message || "Failed to update daily workout plan.";
      toast({ title: "Plan Update Error", description: `Could not save or clear plan: ${specificErrorMsg}`, variant: "destructive" });
      throw new Error(`Failed to update plan: ${specificErrorMsg}`);
    }
  };


  const addWorkoutLog = async (logEntry: WorkoutLog) => {
    if (!currentUser || !firebaseDbService) {
      const errorMessage = "User or Firestore not available for addWorkoutLog.";
      setAppFirebaseInitializationError(new Error(errorMessage));
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
      throw new Error(errorMessage);
    }
    setIsLoading(true);
    try {
      const logsColRef = collection(firebaseDbService, "userWorkoutLogs", currentUser.uid, "logs");
      const docRef = await addDoc(logsColRef, { ...logEntry, userId: currentUser.uid });
      const newLogWithId = { ...logEntry, id: docRef.id, userId: currentUser.uid };

      setWorkoutLogsState(prevLogs =>
        [newLogWithId, ...prevLogs]
        .sort((a,b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0,50)
      );

      let newPRsFound = false;
      const currentPRsCopy: UserPRData = JSON.parse(JSON.stringify(userPRs || {}));
      let prUpdateToastMessages: { title: string; description: string }[] = [];

      if (!newLogWithId.skipped) {
        for (const loggedEx of newLogWithId.completedExercises) {
            for (const set of loggedEx.sets) {
            if (set.reps > 0 && set.weight > 0) {
                const exerciseName = loggedEx.exerciseName;
                const reps = set.reps;
                const weight = set.weight;

                const existingExercisePRs = currentPRsCopy[exerciseName] || {};
                const existingRepPR = existingExercisePRs[reps];

                if (!existingRepPR || weight > existingRepPR.weight) {
                newPRsFound = true;
                currentPRsCopy[exerciseName] = {
                    ...existingExercisePRs,
                    [reps]: { weight, date: newLogWithId.date },
                };
                prUpdateToastMessages.push({
                    title: "New PR Achieved! \uD83C\uDF89",
                    description: `${exerciseName}: ${reps} reps at ${weight}kg!`,
                });
                }
            }
            }
        }
      }

      if (newPRsFound) {
        await setDoc(doc(firebaseDbService, "userPRs", currentUser.uid), currentPRsCopy);
        setUserPRsState(currentPRsCopy);
        prUpdateToastMessages.forEach(toastMsg => toast(toastMsg));
      }

      if (newLogWithId.workoutPlanId && dailyWorkoutPlan && newLogWithId.workoutPlanId === dailyWorkoutPlan.id) {
        try {
          await setDailyWorkoutPlan(null); 
          toast({ title: "Plan Logged & Cleared", description: "Today's workout plan has been cleared from the dashboard." });
        } catch (error: any) {
          console.error("Error clearing daily workout plan after logging:", error);
          toast({ title: "Logging Error", description: `Workout logged, but failed to clear plan: ${error.message}`, variant: "destructive" });
        }
      }

    } catch (error: any) {
      console.error("Error adding workout log or updating PRs to Firestore:", error);
      const specificErrorMsg = error.message || "Failed to save workout log or update PRs.";
      toast({ title: "Save Error", description: specificErrorMsg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const clearWorkoutLogs = async () => {
    if (!currentUser || !firebaseDbService) {
      const errorMessage = "User or Firestore not available for clearWorkoutLogs.";
      setAppFirebaseInitializationError(new Error(errorMessage));
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
      throw new Error(errorMessage);
    }
    setIsLoading(true);
    try {
      const logsColRef = collection(firebaseDbService, "userWorkoutLogs", currentUser.uid, "logs");
      const querySnapshot = await getDocs(logsColRef);
      const batch = writeBatch(firebaseDbService);
      querySnapshot.docs.forEach(docSnap => batch.delete(docSnap.ref));
      await batch.commit();
      setWorkoutLogsState([]);
      toast({ title: "Success", description: "All workout logs cleared."});
    } catch (error: any) {
      console.error("Error clearing workout logs from Firestore:", error);
      const specificErrorMsg = error.message || "Failed to clear workout logs.";
      toast({ title: "Error", description: specificErrorMsg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const setAIFeedback = async (feedback: PersonalizedAIFeedback | null) => {
    if (!currentUser || !firebaseDbService) {
        const errorMessage = "User or Firestore not available for setAIFeedback.";
        setAppFirebaseInitializationError(new Error(errorMessage));
        toast({ title: "Error", description: errorMessage, variant: "destructive" });
        throw new Error(errorMessage);
    }
    setIsLoading(true);
    try {
       if (feedback) {
        const feedbackDataToSave: Partial<PersonalizedAIFeedback> = {...feedback, userId: currentUser.uid};
        if (feedbackDataToSave.goalAdjustmentSuggestion === undefined) {
            delete feedbackDataToSave.goalAdjustmentSuggestion;
        }
        await setDoc(doc(firebaseDbService, "userAIFeedback", currentUser.uid), feedbackDataToSave);
        setAIFeedbackState({...feedback, userId: currentUser.uid});
      } else {
        setAIFeedbackState(null);
      }
    } catch (error: any) {
        console.error("Error setting AI feedback to Firestore:", error);
        const specificErrorMsg = error.message || "Failed to save AI feedback.";
        toast({ title: "Save Error", description: specificErrorMsg, variant: "destructive" });
        throw error;
    } finally {
      setIsLoading(false);
    }
  }

  const addUserExercise = async (exerciseData: Omit<UserExercise, 'id' | 'userId'>) => {
    if (!currentUser || !firebaseDbService) {
      const errorMessage = "User or Firestore not available for addUserExercise.";
      setAppFirebaseInitializationError(new Error(errorMessage));
      toast({ title: "Error", description: errorMessage, variant: "destructive" });
      throw new Error(errorMessage);
    }
    setIsLoading(true);
    try {
      const exerciseDataToSave: Partial<UserExercise> = { ...exerciseData, userId: currentUser.uid };
      if (exerciseDataToSave.notes === undefined) delete exerciseDataToSave.notes;
      if (exerciseDataToSave.youtubeEmbedId === undefined) delete exerciseDataToSave.youtubeEmbedId;

      const exercisesColRef = collection(firebaseDbService, "users", currentUser.uid, "customExercises");
      const docRef = await addDoc(exercisesColRef, exerciseDataToSave);
      const newExercise: UserExercise = { ...exerciseData, id: docRef.id, userId: currentUser.uid } as UserExercise; 
      setUserExercisesState(prevExercises => [...prevExercises, newExercise].sort((a,b) => a.name.localeCompare(b.name)));
    } catch (error: any) {
      console.error("Error adding custom exercise to Firestore:", error);
      const specificErrorMsg = error.message || "Failed to save custom exercise.";
      toast({ title: "Save Error", description: specificErrorMsg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signUpWithEmail = async (email: string, pass: string): Promise<FirebaseUser> => {
    if (!firebaseAuthService) {
      const error = new Error("Firebase Auth service not initialized for signup.");
      setAppFirebaseInitializationError(error);
      setIsLoading(false); 
      throw error;
    }
    setIsLoading(true);
    try {
      const userCredential = await createUserWithEmailAndPassword(firebaseAuthService, email, pass);
      return userCredential.user;
    } catch (error: any) {
      console.error("Signup error:", error);
      setAppFirebaseInitializationError(error instanceof Error ? error : new Error("Failed to sign up."));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signInWithEmail = async (email: string, pass: string): Promise<FirebaseUser> => {
    if (!firebaseAuthService) {
      const error = new Error("Firebase Auth service not initialized for signin.");
      setAppFirebaseInitializationError(error);
      setIsLoading(false); 
      throw error;
    }
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(firebaseAuthService, email, pass);
      return userCredential.user;
    } catch (error: any) {
      console.error("Login error:", error);
      setAppFirebaseInitializationError(error instanceof Error ? error : new Error("Failed to sign in."));
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  const signOutUser = async () => {
    if (!firebaseAuthService) {
      setAppFirebaseInitializationError(new Error("Firebase Auth service not initialized for signout."));
      return;
    }
    try {
      await signOut(firebaseAuthService);
    } catch (error: any) {
      console.error("Sign out error:", error);
      setAppFirebaseInitializationError(error.message ? new Error(error.message) : new Error("Failed to sign out."));
      toast({title: "Sign Out Error", description: error.message || "Failed to sign out.", variant: "destructive"})
    }
  };

  const setSelectedExercisesForLog = (selection: SelectedExercisesPayload | null) => {
    setSelectedExercisesForLogState(selection);
  };

  return (
    <AppContext.Provider value={{
      currentUser, userProfile, setUserProfile,
      dailyWorkoutPlan, setDailyWorkoutPlan,
      workoutLogs, addWorkoutLog, clearWorkoutLogs,
      aiFeedback, setAIFeedback,
      userExercises, addUserExercise,
      userPRs,
      isOnboarded,
      isLoading, setIsLoading,
      authLoading,
      signUpWithEmail, signInWithEmail, signOutUser,
      appFirebaseInitializationError,
      selectedExercisesForLog, setSelectedExercisesForLog
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
