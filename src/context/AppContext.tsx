
"use client";

import type { ReactNode } from "react";
import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { User as FirebaseUser } from 'firebase/auth';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged
} from 'firebase/auth';
import {
  doc, setDoc, getDoc, collection, addDoc, getDocs,
  query, orderBy, limit, deleteDoc, writeBatch
} from 'firebase/firestore';
import {
  auth as firebaseAuthService,
  db as firebaseDbService,
  firebaseInitializationError as initialFirebaseError
} from '@/lib/firebase';
import type {
  UserProfile, DailyWorkoutPlan, WorkoutLog,
  PersonalizedAIFeedback, UserExercise, UserPRData, SelectedExercisesPayload
} from "@/types";
import { useToast } from "@/hooks/use-toast";

// ─── Context type ─────────────────────────────────────────────────────────────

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
  addUserExercise: (data: Omit<UserExercise, 'id' | 'userId'>) => Promise<void>;
  deleteUserExercise: (exerciseId: string) => Promise<void>;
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

// ─── Guard helpers ────────────────────────────────────────────────────────────

function requireFirestore() {
  if (!firebaseDbService) throw new Error("Firestore is not available. Check your Firebase configuration.");
  return firebaseDbService;
}

function requireAuth() {
  if (!firebaseAuthService) throw new Error("Firebase Auth is not available. Check your Firebase configuration.");
  return firebaseAuthService;
}

// ─── Provider ─────────────────────────────────────────────────────────────────

export function AppProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser]           = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfileState]      = useState<UserProfile | null>(null);
  const [dailyWorkoutPlan, setDailyWorkoutPlanState] = useState<DailyWorkoutPlan | null>(null);
  const [workoutLogs, setWorkoutLogsState]      = useState<WorkoutLog[]>([]);
  const [aiFeedback, setAIFeedbackState]        = useState<PersonalizedAIFeedback | null>(null);
  const [userExercises, setUserExercisesState]  = useState<UserExercise[]>([]);
  const [userPRs, setUserPRsState]              = useState<UserPRData>({});
  const [isLoading, setIsLoading]               = useState(false);
  const [authLoading, setAuthLoading]           = useState(true);
  const [appFirebaseInitializationError, setAppFirebaseInitializationError] =
    useState<Error | null>(initialFirebaseError);
  const [selectedExercisesForLog, setSelectedExercisesForLogState] =
    useState<SelectedExercisesPayload | null>(null);

  const { toast } = useToast();
  const isOnboarded = !!userProfile;

  // ─── Data fetchers ───────────────────────────────────────────────────────

  const fetchUserProfile = async (uid: string) => {
    const db = requireFirestore();
    const snap = await getDoc(doc(db, "userProfiles", uid));
    setUserProfileState(snap.exists() ? (snap.data() as UserProfile) : null);
  };

  const fetchDailyWorkoutPlan = async (uid: string) => {
    const db = requireFirestore();
    const snap = await getDoc(doc(db, "userDailyWorkoutPlans", uid));
    setDailyWorkoutPlanState(snap.exists() ? (snap.data() as DailyWorkoutPlan) : null);
  };

  const fetchWorkoutLogs = async (uid: string) => {
    const db = requireFirestore();
    const q = query(
      collection(db, "userWorkoutLogs", uid, "logs"),
      orderBy("date", "desc"),
      limit(50)
    );
    const snap = await getDocs(q);
    setWorkoutLogsState(snap.docs.map(d => ({ id: d.id, ...d.data() } as WorkoutLog)));
  };

  const fetchAIFeedback = async (uid: string) => {
    const db = requireFirestore();
    const snap = await getDoc(doc(db, "userAIFeedback", uid));
    setAIFeedbackState(snap.exists() ? (snap.data() as PersonalizedAIFeedback) : null);
  };

  const fetchUserExercises = async (uid: string) => {
    const db = requireFirestore();
    const q = query(collection(db, "users", uid, "customExercises"), orderBy("name"));
    const snap = await getDocs(q);
    setUserExercisesState(snap.docs.map(d => ({ id: d.id, ...d.data() } as UserExercise)));
  };

  const fetchUserPRs = async (uid: string) => {
    const db = requireFirestore();
    const snap = await getDoc(doc(db, "userPRs", uid));
    setUserPRsState(snap.exists() ? (snap.data() as UserPRData) : {});
  };

  // ─── Auth listener ───────────────────────────────────────────────────────

  useEffect(() => {
    if (initialFirebaseError) {
      setAuthLoading(false);
      return;
    }
    if (!firebaseAuthService || !firebaseDbService) {
      setAppFirebaseInitializationError(
        new Error("Firebase services are unavailable. Check your configuration.")
      );
      setAuthLoading(false);
      return;
    }

    setAuthLoading(true);
    const unsubscribe = onAuthStateChanged(firebaseAuthService, async (user) => {
      setCurrentUser(user);
      if (user) {
        setAppFirebaseInitializationError(null);
        setIsLoading(true);
        try {
          // Profile must resolve first (isOnboarded depends on it)
          await fetchUserProfile(user.uid);
          // All other data can load in parallel
          await Promise.all([
            fetchDailyWorkoutPlan(user.uid),
            fetchWorkoutLogs(user.uid),
            fetchAIFeedback(user.uid),
            fetchUserExercises(user.uid),
            fetchUserPRs(user.uid),
          ]);
        } catch (error: unknown) {
          // Data fetch errors are logged but do NOT set appFirebaseInitializationError
          // (that is reserved for genuine Firebase init failures)
          const msg = error instanceof Error ? error.message : 'Unknown error during data fetch.';
          console.error("Error fetching initial user data:", msg, error);
          toast({
            title: "Data Load Error",
            description: "Some data failed to load. Please refresh the page.",
            variant: "destructive",
          });
        } finally {
          setIsLoading(false);
        }
      } else {
        // Clear all state on sign-out
        setUserProfileState(null);
        setDailyWorkoutPlanState(null);
        setWorkoutLogsState([]);
        setAIFeedbackState(null);
        setUserExercisesState([]);
        setUserPRsState({});
        setAppFirebaseInitializationError(null);
      }
      setAuthLoading(false);
    });

    return () => unsubscribe();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ─── Write operations ────────────────────────────────────────────────────

  /**
   * Save or clear user profile in Firestore.
   * Note: callers own their loading state — this function does NOT toggle isLoading.
   */
  const setUserProfile = async (profile: UserProfile | null) => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    try {
      if (profile) {
        await setDoc(doc(db, "userProfiles", currentUser.uid), profile);
        setUserProfileState(profile);
      } else {
        setUserProfileState(null);
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to save profile.";
      console.error("setUserProfile error:", msg);
      toast({ title: "Save Error", description: msg, variant: "destructive" });
      throw error;
    }
  };

  /**
   * Save or delete the daily workout plan for the current user.
   */
  const setDailyWorkoutPlan = async (plan: DailyWorkoutPlan | null) => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    try {
      if (plan) {
        // Strip undefined optional fields to avoid Firestore errors
        const data: Record<string, unknown> = { ...plan };
        (["planImageUrl", "notes", "warmUp", "coolDown"] as const).forEach((key) => {
          if (data[key] === undefined) delete data[key];
        });
        await setDoc(doc(db, "userDailyWorkoutPlans", currentUser.uid), data);
        setDailyWorkoutPlanState(plan);
      } else {
        await deleteDoc(doc(db, "userDailyWorkoutPlans", currentUser.uid));
        setDailyWorkoutPlanState(null);
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to update workout plan.";
      console.error("setDailyWorkoutPlan error:", msg);
      toast({ title: "Plan Update Error", description: msg, variant: "destructive" });
      throw error;
    }
  };

  /**
   * Add a new workout log entry and automatically detect Personal Records.
   */
  const addWorkoutLog = async (logEntry: WorkoutLog) => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    setIsLoading(true);
    try {
      const logsRef = collection(db, "userWorkoutLogs", currentUser.uid, "logs");
      const docRef = await addDoc(logsRef, { ...logEntry, userId: currentUser.uid });
      const saved: WorkoutLog = { ...logEntry, id: docRef.id, userId: currentUser.uid };

      setWorkoutLogsState(prev =>
        [saved, ...prev]
          .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
          .slice(0, 50)
      );

      // ── PR detection ──
      if (!saved.skipped) {
        const updatedPRs: UserPRData = JSON.parse(JSON.stringify(userPRs ?? {}));
        const newPRMessages: { title: string; description: string }[] = [];

        for (const ex of saved.completedExercises) {
          for (const set of ex.sets) {
            if (set.reps > 0 && set.weight > 0) {
              const existing = updatedPRs[ex.exerciseName]?.[set.reps];
              if (!existing || set.weight > existing.weight) {
                updatedPRs[ex.exerciseName] = {
                  ...(updatedPRs[ex.exerciseName] ?? {}),
                  [set.reps]: { weight: set.weight, date: saved.date },
                };
                newPRMessages.push({
                  title: "New PR! 🎉",
                  description: `${ex.exerciseName}: ${set.reps} reps @ ${set.weight} kg`,
                });
              }
            }
          }
        }

        if (newPRMessages.length > 0) {
          await setDoc(doc(db, "userPRs", currentUser.uid), updatedPRs);
          setUserPRsState(updatedPRs);
          newPRMessages.forEach(m => toast(m));
        }
      }

      // ── Clear associated plan after logging ──
      if (saved.workoutPlanId && dailyWorkoutPlan?.id === saved.workoutPlanId) {
        try {
          await setDailyWorkoutPlan(null);
          toast({ title: "Plan Logged & Cleared", description: "Today's plan has been cleared from the dashboard." });
        } catch {
          console.warn("Could not clear daily plan after logging workout.");
        }
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to save workout log.";
      console.error("addWorkoutLog error:", msg);
      toast({ title: "Save Error", description: msg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Batch-delete all workout logs for the current user.
   */
  const clearWorkoutLogs = async () => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    setIsLoading(true);
    try {
      const logsRef = collection(db, "userWorkoutLogs", currentUser.uid, "logs");
      const snap = await getDocs(logsRef);
      const batch = writeBatch(db);
      snap.docs.forEach(d => batch.delete(d.ref));
      await batch.commit();
      setWorkoutLogsState([]);
      toast({ title: "Cleared", description: "All workout logs have been removed." });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to clear workout logs.";
      console.error("clearWorkoutLogs error:", msg);
      toast({ title: "Error", description: msg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Save AI feedback.
   * Note: callers own their loading state — this does NOT toggle isLoading.
   */
  const setAIFeedback = async (feedback: PersonalizedAIFeedback | null) => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    try {
      if (feedback) {
        const data: Partial<PersonalizedAIFeedback> = { ...feedback, userId: currentUser.uid };
        if (data.goalAdjustmentSuggestion === undefined) delete data.goalAdjustmentSuggestion;
        await setDoc(doc(db, "userAIFeedback", currentUser.uid), data);
        setAIFeedbackState({ ...feedback, userId: currentUser.uid });
      } else {
        setAIFeedbackState(null);
      }
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to save AI feedback.";
      console.error("setAIFeedback error:", msg);
      toast({ title: "Save Error", description: msg, variant: "destructive" });
      throw error;
    }
  };

  /**
   * Add a custom exercise to the user's library.
   */
  const addUserExercise = async (exerciseData: Omit<UserExercise, 'id' | 'userId'>) => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    setIsLoading(true);
    try {
      const payload: Partial<UserExercise> = { ...exerciseData, userId: currentUser.uid };
      if (payload.notes === undefined) delete payload.notes;
      if (payload.youtubeEmbedId === undefined) delete payload.youtubeEmbedId;

      const ref = collection(db, "users", currentUser.uid, "customExercises");
      const docRef = await addDoc(ref, payload);
      const saved: UserExercise = { ...exerciseData, id: docRef.id, userId: currentUser.uid };
      setUserExercisesState(prev => [...prev, saved].sort((a, b) => a.name.localeCompare(b.name)));
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to save custom exercise.";
      console.error("addUserExercise error:", msg);
      toast({ title: "Save Error", description: msg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Delete a custom exercise from the user's library.
   */
  const deleteUserExercise = async (exerciseId: string) => {
    if (!currentUser) throw new Error("No authenticated user.");
    const db = requireFirestore();
    setIsLoading(true);
    try {
      await deleteDoc(doc(db, "users", currentUser.uid, "customExercises", exerciseId));
      setUserExercisesState(prev => prev.filter(ex => ex.id !== exerciseId));
      toast({ title: "Removed", description: "Exercise removed from your library." });
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Failed to delete exercise.";
      console.error("deleteUserExercise error:", msg);
      toast({ title: "Error", description: msg, variant: "destructive" });
      throw error;
    } finally {
      setIsLoading(false);
    }
  };

  // ─── Auth operations ─────────────────────────────────────────────────────

  const signUpWithEmail = async (email: string, pass: string): Promise<FirebaseUser> => {
    const authSvc = requireAuth();
    try {
      const { user } = await createUserWithEmailAndPassword(authSvc, email, pass);
      return user;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Sign up failed.";
      console.error("signUpWithEmail error:", msg);
      throw error;
    }
  };

  const signInWithEmail = async (email: string, pass: string): Promise<FirebaseUser> => {
    const authSvc = requireAuth();
    try {
      const { user } = await signInWithEmailAndPassword(authSvc, email, pass);
      return user;
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Sign in failed.";
      console.error("signInWithEmail error:", msg);
      throw error;
    }
  };

  const signOutUser = async () => {
    const authSvc = requireAuth();
    try {
      await signOut(authSvc);
    } catch (error: unknown) {
      const msg = error instanceof Error ? error.message : "Sign out failed.";
      console.error("signOutUser error:", msg);
      toast({ title: "Sign Out Error", description: msg, variant: "destructive" });
    }
  };

  const setSelectedExercisesForLog = (selection: SelectedExercisesPayload | null) => {
    setSelectedExercisesForLogState(selection);
  };

  // ─── Provider value ──────────────────────────────────────────────────────

  return (
    <AppContext.Provider value={{
      currentUser, userProfile, setUserProfile,
      dailyWorkoutPlan, setDailyWorkoutPlan,
      workoutLogs, addWorkoutLog, clearWorkoutLogs,
      aiFeedback, setAIFeedback,
      userExercises, addUserExercise, deleteUserExercise,
      userPRs,
      isOnboarded,
      isLoading, setIsLoading,
      authLoading,
      signUpWithEmail, signInWithEmail, signOutUser,
      appFirebaseInitializationError,
      selectedExercisesForLog, setSelectedExercisesForLog,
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
