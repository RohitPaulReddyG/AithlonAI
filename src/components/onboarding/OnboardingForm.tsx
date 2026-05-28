
"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { useAppContext } from "@/context/AppContext";
import { useRouter } from "next/navigation";
import { useToast } from "@/hooks/use-toast";
import { generateTrainingPersona } from "@/ai/flows/generate-training-persona";
import type { UserProfile } from "@/types";
import {
  Loader2,
  User,
  Target,
  ShieldCheck,
  Download,
  Trash2,
  Activity,
  Dumbbell,
  Brain,
  Sparkles,
} from "lucide-react";
import { useEffect } from "react";

// ─── Zod Schema ───────────────────────────────────────────────────────────────
const onboardingFormSchema = z.object({
  name: z.string().min(1, "Please enter your name.").max(80, "Name too long"),
  age: z.coerce
    .number()
    .min(12, "Must be at least 12 years old")
    .max(100, "Age seems too high"),
  gender: z.enum(["male", "female", "other"], {
    required_error: "Please select a gender.",
  }),
  weight: z.coerce
    .number()
    .min(30, "Minimum 30 kg")
    .max(300, "Weight seems too high"),
  height: z.coerce
    .number()
    .min(100, "Minimum 100 cm")
    .max(250, "Height seems too high"),
  goals: z.string().min(3, "Please describe your fitness goals."),
  equipmentAccess: z.enum(["home", "gym"], {
    required_error: "Please select equipment access.",
  }),
  injuriesOrRestrictions: z.string().optional(),
  pastTrainingExperience: z.enum(["beginner", "intermediate", "advanced"], {
    required_error: "Please select your training experience.",
  }),
});

type OnboardingFormValues = z.infer<typeof onboardingFormSchema>;

// ─── Sub-components ───────────────────────────────────────────────────────────

function SectionHeader({
  icon: Icon,
  label,
}: {
  icon: React.ElementType;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3 mb-6">
      <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30">
        <Icon className="h-4 w-4 text-primary" />
      </div>
      <h2 className="font-outfit font-light text-xl text-on-surface">{label}</h2>
    </div>
  );
}

function FieldWrapper({
  label,
  error,
  children,
}: {
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="space-y-2 group">
      <label className="block text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant group-focus-within:text-primary transition-colors duration-200">
        {label}
      </label>
      {children}
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  );
}

const inputBase =
  "w-full bg-transparent border-0 border-b border-white/15 focus:border-primary text-on-surface py-2.5 text-sm font-sans placeholder:text-on-surface-variant/40 focus:outline-none focus:ring-0 transition-colors duration-200";

const goalPresets = [
  "Muscle Gain",
  "Fat Loss",
  "Endurance",
  "Strength",
  "Flexibility",
  "Active Recovery",
];

const experienceLevels = [
  { value: "beginner",     label: "Beginner",     sub: "< 6 months"    },
  { value: "intermediate", label: "Intermediate", sub: "6 mo – 2 years" },
  { value: "advanced",     label: "Advanced",     sub: "> 2 years"      },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export function OnboardingForm() {
  const { setUserProfile, userProfile, isLoading, setIsLoading, currentUser } =
    useAppContext();
  const router = useRouter();
  const { toast } = useToast();

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    formState: { errors },
    reset,
  } = useForm<OnboardingFormValues>({
    resolver: zodResolver(onboardingFormSchema),
  });

  const watchedGender     = watch("gender");
  const watchedEquipment  = watch("equipmentAccess");
  const watchedExperience = watch("pastTrainingExperience");
  const watchedGoals      = watch("goals");
  const watchedName       = watch("name");

  useEffect(() => {
    if (userProfile) {
      reset({
        name:                   userProfile.name || "",
        age:                    userProfile.age,
        gender:                 userProfile.gender as "male" | "female" | "other",
        weight:                 userProfile.weight,
        height:                 userProfile.height,
        goals:                  userProfile.goals,
        equipmentAccess:        userProfile.equipmentAccess,
        injuriesOrRestrictions: userProfile.injuriesOrRestrictions || "",
        pastTrainingExperience: userProfile.pastTrainingExperience,
      });
    }
  }, [userProfile, reset]);

  async function onSubmit(data: OnboardingFormValues) {
    if (!currentUser) {
      toast({ title: "Error", description: "You must be logged in.", variant: "destructive" });
      router.push("/login");
      return;
    }
    setIsLoading(true);
    try {
      const personaResult = await generateTrainingPersona({
        age:                    data.age,
        gender:                 data.gender,
        weight:                 data.weight,
        height:                 data.height,
        goals:                  data.goals,
        equipmentAccess:        data.equipmentAccess,
        injuriesOrRestrictions: data.injuriesOrRestrictions || "None",
        pastTrainingExperience: data.pastTrainingExperience,
      });

      const newProfile: UserProfile = {
        id:                     currentUser.uid,
        name:                   data.name,
        age:                    data.age,
        gender:                 data.gender,
        weight:                 data.weight,
        height:                 data.height,
        goals:                  data.goals,
        equipmentAccess:        data.equipmentAccess,
        injuriesOrRestrictions: data.injuriesOrRestrictions || "",
        pastTrainingExperience: data.pastTrainingExperience,
        trainingPersona:        personaResult.persona,
      };

      await setUserProfile(newProfile);

      toast({
        title: userProfile ? "Profile Updated!" : "Profile Saved!",
        description: userProfile
          ? "Your training persona and profile have been updated."
          : `Welcome, ${data.name}! Your AI training persona has been generated.`,
      });
    } catch (error) {
      console.error("Onboarding error:", error);
      toast({
        title: "Error",
        description: "Could not save profile. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="w-full max-w-5xl mx-auto space-y-8">
      {/* Page Header */}
      <div className="space-y-2">
        <h1 className="font-outfit font-light text-4xl text-on-surface glow-silver">
          {userProfile ? "Profile Settings" : "Welcome to Aithlon AI"}
        </h1>
        <p className="font-sans text-sm text-on-surface-variant opacity-80 max-w-2xl">
          {userProfile
            ? "Manage your athletic identity and biometric data to keep your AI performance models accurate."
            : "Tell us about yourself so we can build your personalised AI training persona."}
        </p>
      </div>

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* ── Left Column (8 cols) ──────────────────────────────────── */}
          <div className="lg:col-span-8 space-y-8">

            {/* Biometric Data */}
            <div className="glass-card rounded-2xl p-8">
              <SectionHeader icon={Activity} label="Biometric Data" />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-7">
                {/* Full Name — spans both columns */}
                <div className="md:col-span-2">
                  <FieldWrapper label="Full Name" error={errors.name?.message}>
                    <input
                      type="text"
                      placeholder="e.g. Alex Johnson"
                      {...register("name")}
                      className={inputBase}
                    />
                  </FieldWrapper>
                </div>

                {/* Age */}
                <FieldWrapper label="Age" error={errors.age?.message}>
                  <input
                    type="number"
                    placeholder="Your age"
                    {...register("age")}
                    className={inputBase}
                  />
                </FieldWrapper>

                {/* Gender */}
                <FieldWrapper label="Gender" error={errors.gender?.message}>
                  <div className="flex gap-2 pt-1">
                    {(["male", "female", "other"] as const).map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setValue("gender", g, { shouldValidate: true })}
                        className={`flex-1 py-2 rounded-xl text-xs font-semibold uppercase tracking-wider border transition-all duration-200 capitalize ${
                          watchedGender === g
                            ? "bg-primary/15 border-primary/50 text-primary"
                            : "bg-surface-container-high border-white/10 text-on-surface-variant hover:border-primary/30"
                        }`}
                      >
                        {g}
                      </button>
                    ))}
                  </div>
                </FieldWrapper>

                {/* Weight */}
                <FieldWrapper label="Weight (kg)" error={errors.weight?.message}>
                  <input
                    type="number"
                    step="0.1"
                    placeholder="e.g. 84.5"
                    {...register("weight")}
                    className={inputBase}
                  />
                </FieldWrapper>

                {/* Height */}
                <FieldWrapper label="Height (cm)" error={errors.height?.message}>
                  <input
                    type="number"
                    placeholder="e.g. 180"
                    {...register("height")}
                    className={inputBase}
                  />
                </FieldWrapper>
              </div>
            </div>

            {/* Performance Goals */}
            <div className="glass-card rounded-2xl p-8">
              <SectionHeader icon={Target} label="Performance Goals" />

              {/* Quick Goal Presets */}
              <div className="mb-5">
                <p className="text-[10px] font-semibold uppercase tracking-widest text-on-surface-variant/60 mb-3">
                  Quick Select
                </p>
                <div className="flex flex-wrap gap-2">
                  {goalPresets.map((preset) => {
                    const active = (watchedGoals || "")
                      .toLowerCase()
                      .includes(preset.toLowerCase());
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() =>
                          setValue("goals", preset, { shouldValidate: true })
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all duration-200 ${
                          active
                            ? "bg-primary/15 border-primary/50 text-primary"
                            : "bg-surface-container-high border-white/10 text-on-surface-variant hover:border-primary/30 hover:text-primary"
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Goals textarea */}
              <FieldWrapper
                label="Describe Your Goals"
                error={errors.goals?.message}
              >
                <textarea
                  rows={3}
                  placeholder="e.g. Build lean muscle, lose 5 kg, improve deadlift strength..."
                  {...register("goals")}
                  className="w-full bg-surface-container-high border border-white/10 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all duration-200 resize-none"
                />
              </FieldWrapper>

              {/* Training Experience */}
              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant mb-3">
                  Training Experience
                </p>
                <div className="grid grid-cols-3 gap-3">
                  {experienceLevels.map(({ value, label, sub }) => (
                    <button
                      key={value}
                      type="button"
                      onClick={() =>
                        setValue(
                          "pastTrainingExperience",
                          value as "beginner" | "intermediate" | "advanced",
                          { shouldValidate: true }
                        )
                      }
                      className={`p-4 rounded-xl border text-left transition-all duration-200 ${
                        watchedExperience === value
                          ? "bg-primary/10 border-primary/40 shadow-[0_0_12px_rgba(173,198,255,0.1)]"
                          : "bg-surface-container-high border-white/10 hover:border-primary/25"
                      }`}
                    >
                      <span
                        className={`block text-sm font-semibold mb-0.5 ${
                          watchedExperience === value ? "text-primary" : "text-on-surface"
                        }`}
                      >
                        {label}
                      </span>
                      <span className="text-xs text-on-surface-variant opacity-70">{sub}</span>
                    </button>
                  ))}
                </div>
                {errors.pastTrainingExperience && (
                  <p className="text-xs text-red-400 mt-2">
                    {errors.pastTrainingExperience.message}
                  </p>
                )}
              </div>

              {/* Equipment Access */}
              <div className="mt-6">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-on-surface-variant mb-3">
                  Equipment Access
                </p>
                <div className="flex gap-3">
                  {(["home", "gym"] as const).map((eq) => (
                    <button
                      key={eq}
                      type="button"
                      onClick={() =>
                        setValue("equipmentAccess", eq, { shouldValidate: true })
                      }
                      className={`flex-1 flex items-center gap-3 p-4 rounded-xl border transition-all duration-200 ${
                        watchedEquipment === eq
                          ? "bg-primary/10 border-primary/40"
                          : "bg-surface-container-high border-white/10 hover:border-primary/25"
                      }`}
                    >
                      <Dumbbell
                        className={`h-5 w-5 ${
                          watchedEquipment === eq ? "text-primary" : "text-on-surface-variant"
                        }`}
                      />
                      <div className="text-left">
                        <span
                          className={`block text-sm font-semibold capitalize ${
                            watchedEquipment === eq ? "text-primary" : "text-on-surface"
                          }`}
                        >
                          {eq === "home" ? "Home Gym" : "Full Gym"}
                        </span>
                        <span className="text-xs text-on-surface-variant opacity-60">
                          {eq === "home"
                            ? "Bodyweight & minimal gear"
                            : "Full equipment access"}
                        </span>
                      </div>
                    </button>
                  ))}
                </div>
                {errors.equipmentAccess && (
                  <p className="text-xs text-red-400 mt-2">
                    {errors.equipmentAccess.message}
                  </p>
                )}
              </div>

              {/* Injuries / Restrictions */}
              <div className="mt-6">
                <FieldWrapper
                  label="Injuries or Restrictions (Optional)"
                  error={errors.injuriesOrRestrictions?.message}
                >
                  <textarea
                    rows={2}
                    placeholder="e.g. previous knee injury, lower back pain..."
                    {...register("injuriesOrRestrictions")}
                    className="w-full bg-surface-container-high border border-white/10 rounded-xl px-4 py-3 text-sm text-on-surface placeholder:text-on-surface-variant/40 focus:outline-none focus:border-primary/50 focus:ring-1 focus:ring-primary/30 transition-all duration-200 resize-none"
                  />
                </FieldWrapper>
                <p className="text-xs text-on-surface-variant/50 mt-1.5">
                  List any physical limitations the AI should account for.
                </p>
              </div>
            </div>
          </div>

          {/* ── Right Column (4 cols) — persona preview ───────────────── */}
          <div className="lg:col-span-4 space-y-6">

            {/* Greeting / persona preview panel */}
            <div className="glass-panel rounded-2xl p-7 border border-primary/15 sticky top-24">
              <div className="flex items-center gap-3 mb-5">
                <div className="w-8 h-8 rounded-full bg-primary/15 flex items-center justify-center border border-primary/30">
                  <Sparkles className="h-4 w-4 text-primary" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-widest text-primary">
                  AI Persona
                </span>
              </div>

              {userProfile?.trainingPersona ? (
                <>
                  {watchedName && (
                    <p className="font-outfit font-light text-2xl text-on-surface mb-3">
                      {watchedName}
                    </p>
                  )}
                  <p className="text-sm text-on-surface-variant leading-relaxed opacity-90">
                    {userProfile.trainingPersona}
                  </p>
                  <div className="mt-5 pt-4 border-t border-white/8 space-y-2">
                    {userProfile.age && (
                      <div className="flex justify-between text-xs">
                        <span className="text-on-surface-variant/60">Age</span>
                        <span className="text-on-surface font-medium">{userProfile.age} yrs</span>
                      </div>
                    )}
                    {userProfile.weight && (
                      <div className="flex justify-between text-xs">
                        <span className="text-on-surface-variant/60">Weight</span>
                        <span className="text-on-surface font-medium">{userProfile.weight} kg</span>
                      </div>
                    )}
                    {userProfile.height && (
                      <div className="flex justify-between text-xs">
                        <span className="text-on-surface-variant/60">Height</span>
                        <span className="text-on-surface font-medium">{userProfile.height} cm</span>
                      </div>
                    )}
                    {userProfile.pastTrainingExperience && (
                      <div className="flex justify-between text-xs">
                        <span className="text-on-surface-variant/60">Level</span>
                        <span className="text-on-surface font-medium capitalize">
                          {userProfile.pastTrainingExperience}
                        </span>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <div className="text-center py-6">
                  <Brain className="w-10 h-10 text-primary/30 mx-auto mb-3" />
                  <p className="text-sm text-on-surface-variant opacity-60 leading-relaxed">
                    Fill in your details and save to generate your personalised AI training persona.
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* ── Save Button ─────────────────────────────────────────────── */}
        <button
          type="submit"
          disabled={isLoading || !currentUser}
          className="w-full mt-8 py-4 rounded-xl text-sm font-semibold btn-premium bg-primary text-primary-foreground disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all duration-300"
        >
          {isLoading ? (
            <span className="flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              {userProfile
                ? "Updating Profile..."
                : "Generating Your AI Persona..."}
            </span>
          ) : userProfile ? (
            "Save Profile Changes"
          ) : (
            "Complete Onboarding & Generate AI Persona"
          )}
        </button>

        {/* ── Data Privacy ────────────────────────────────────────────── */}
        <div className="glass-card rounded-2xl p-7 mt-8 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
          <div className="flex items-start gap-4">
            <div className="w-8 h-8 rounded-full bg-primary/10 flex items-center justify-center border border-primary/20 mt-0.5 shrink-0">
              <ShieldCheck className="h-4 w-4 text-primary" />
            </div>
            <div>
              <h3 className="font-outfit font-light text-lg text-on-surface mb-1">
                Data Privacy
              </h3>
              <p className="text-on-surface-variant text-xs leading-relaxed max-w-xl opacity-75">
                Your biometric data is encrypted end-to-end. Aithlon AI never
                sells your health data to third parties.
              </p>
            </div>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              type="button"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl border border-white/10 text-sm text-on-surface hover:border-primary/30 hover:text-primary transition-all duration-200"
            >
              <Download className="w-4 h-4" />
              Download Data
            </button>
            <button
              type="button"
              className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/25 text-sm text-red-400 hover:bg-red-500/20 transition-all duration-200"
            >
              <Trash2 className="w-4 h-4" />
              Delete Account
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
