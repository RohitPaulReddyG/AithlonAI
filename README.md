
# Aithlon AI Gym

Welcome to Aithlon AI Gym, your personal AI-powered fitness trainer! This application is designed to help you achieve your fitness goals with smart onboarding, AI-generated daily workout plans, exercise demos, activity tracking, progress visualization, and personalized AI feedback.

## Core Features

-   **Smart Onboarding**: Collects user details (age, gender, weight, height, goals, equipment access, injuries, experience) to tailor the experience.
-   **AI Daily Workout Plan Generator**: Generates daily workout splits (Push/Pull/Legs, Full Body, etc.), suggests sets, reps, rest times, warmups, and adjusts difficulty based on feedback.
-   **AI Training Persona**: Creates a unique training persona based on your profile to guide your fitness journey.
-   **Exercise Demos**: Displays pre-recorded exercise demos (primarily from YouTube) or embedded animations.
-   **Activity Tracking Log**: Allows users to log completed exercises, sets, reps, weight lifted, rest days, and estimated calories.
-   **Progress Dashboard & Graphs**: Visualizes progress with graphs for weight change, reps/weight over time, and workout streaks.
-   **Personalized AI Feedback**: Uses AI to provide feedback on progress, analyze trends, and suggest adjustments.
-   **Custom Exercise Management**: Users can add and manage their own custom exercises.
-   **Cloud & Local Storage**: Workout logs and user data are stored securely.

## Tech Stack

-   **Frontend**: Next.js (App Router), React, TypeScript
-   **UI**: ShadCN UI Components, Tailwind CSS
-   **State Management**: React Context API
-   **AI Functionality**: Genkit (with Google Gemini models)
-   **Backend & Database**: Firebase (Authentication, Firestore)
-   **Styling**: Tailwind CSS, CSS Variables (via `globals.css`)
-   **Forms**: React Hook Form with Zod for validation

## Prerequisites

Before you begin, ensure you have the following installed:

-   [Node.js](https://nodejs.org/) (v18 or later recommended)
-   [npm](https://www.npmjs.com/) or [yarn](https://yarnpkg.com/)
-   A Firebase project.
-   Access to Google AI models via Genkit (ensure your environment is set up to authenticate with Google Cloud if running Genkit flows locally).

## Environment Setup

This project uses Firebase for backend services. You'll need to configure your Firebase project credentials.

1.  **Create a Firebase Project**:
    *   Go to the [Firebase Console](https://console.firebase.google.com/).
    *   Create a new project or use an existing one.
    *   Add a Web app to your Firebase project.

2.  **Enable Firebase Services**:
    *   **Authentication**: Enable Email/Password sign-in method.
    *   **Firestore**: Create a Firestore database in Native mode. You'll need to set up appropriate security rules. For development, you can start with rules that allow read/write if authenticated:
        ```json
        rules_version = '2';
        service cloud.firestore {
          match /databases/{database}/documents {
            // Allow authenticated users to read and write their own data
            match /userProfiles/{userId} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
            match /userDailyWorkoutPlans/{userId} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
            match /userAIFeedback/{userId} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
            match /userPRs/{userId} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
            match /userWorkoutLogs/{userId}/logs/{logId} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
            match /users/{userId}/customExercises/{exerciseId} {
              allow read, write: if request.auth != null && request.auth.uid == userId;
            }
            // Add other rules as needed
          }
        }
        ```
        **Note**: These are basic rules. For production, review and refine them according to your security needs.

3.  **Get Firebase Configuration**:
    *   In your Firebase project settings, find your Web app's Firebase SDK configuration snippet. It will look something like this:
        ```javascript
        const firebaseConfig = {
          apiKey: "YOUR_API_KEY",
          authDomain: "YOUR_AUTH_DOMAIN",
          projectId: "YOUR_PROJECT_ID",
          storageBucket: "YOUR_STORAGE_BUCKET",
          messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
          appId: "YOUR_APP_ID"
        };
        ```

4.  **Create `.env.local` file**:
    *   In the root of your project, create a file named `.env.local`.
    *   Add your Firebase configuration variables to this file, prefixed with `NEXT_PUBLIC_`:
        ```env
        NEXT_PUBLIC_FIREBASE_API_KEY=YOUR_API_KEY
        NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=YOUR_AUTH_DOMAIN
        NEXT_PUBLIC_FIREBASE_PROJECT_ID=YOUR_PROJECT_ID
        NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=YOUR_STORAGE_BUCKET
        NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=YOUR_MESSAGING_SENDER_ID
        NEXT_PUBLIC_FIREBASE_APP_ID=YOUR_APP_ID

        # For Genkit (Google AI) - ensure these are set in your environment
        # GOOGLE_API_KEY=YOUR_GOOGLE_AI_STUDIO_API_KEY (if using Google AI Studio directly with Genkit)
        # Or, if using Vertex AI with Genkit, ensure your gcloud CLI is authenticated.
        ```
    *   **Important**: Replace `YOUR_...` placeholders with your actual Firebase project values.
    *   The Genkit flows might require `GOOGLE_API_KEY` or appropriate Google Cloud authentication depending on the models and configuration in `src/ai/genkit.ts`.

## Getting Started

1.  **Clone the repository** (if you're working outside Firebase Studio):
    ```bash
    git clone <repository-url>
    cd aithlon-ai-gym
    ```

2.  **Install dependencies**:
    ```bash
    npm install
    # or
    yarn install
    ```

## Running the Application

Aithlon AI Gym consists of a Next.js frontend and Genkit for AI functionalities. You'll typically run them in separate terminal sessions.

1.  **Run the Next.js Development Server**:
    This starts the main application.
    ```bash
    npm run dev
    ```
    The app will usually be available at `http://localhost:9002` (as per `package.json`).

2.  **Run the Genkit Development Server** (for AI flows):
    This starts the Genkit server, making your AI flows available.
    ```bash
    npm run genkit:dev
    ```
    Or, to watch for changes in AI flow files:
    ```bash
    npm run genkit:watch
    ```
    The Genkit development UI is typically available at `http://localhost:4000`.

## Scripts Overview

-   `npm run dev`: Starts the Next.js development server (Turbopack enabled, port 9002).
-   `npm run genkit:dev`: Starts the Genkit development server.
-   `npm run genkit:watch`: Starts the Genkit development server with file watching.
-   `npm run build`: Builds the Next.js application for production.
-   `npm run start`: Starts the Next.js production server (after building).
-   `npm run lint`: Lints the codebase using Next.js's built-in ESLint configuration.
-   `npm run typecheck`: Runs TypeScript to check for type errors.

## Application Structure

-   `src/app/`: Contains the Next.js pages using the App Router.
    -   `layout.tsx`: Root layout of the application.
    -   `page.tsx`: Main entry/redirect page.
    -   `globals.css`: Global styles and Tailwind CSS theme configuration (CSS variables).
    -   `dashboard/`, `login/`, `onboarding/`, etc.: Route-specific pages and components.
-   `src/components/`: Shared React components.
    -   `ui/`: ShadCN UI components.
    -   `layout/`: Layout components like `AppShell`, `Header`.
    -   Domain-specific components (e.g., `dashboard/`, `onboarding/`).
-   `src/ai/`: Genkit AI related code.
    -   `genkit.ts`: Genkit global configuration.
    -   `dev.ts`: Entry point for running Genkit in development.
    -   `flows/`: Contains all the Genkit AI flows (e.g., `generateDailyWorkoutPlan.ts`).
-   `src/context/`: React Context for global state management (`AppContext.tsx`).
-   `src/hooks/`: Custom React hooks (e.g., `useAuthRedirect.ts`).
-   `src/lib/`: Utility functions and library configurations.
    -   `firebase.ts`: Firebase initialization and service exports.
    -   `utils.ts`: General utility functions (like `cn` for classnames).
-   `src/types/`: TypeScript type definitions.
-   `src/data/`: Static data, like `predefinedExercises.ts`.
-   `public/`: Static assets.

## Customization and Extension

-   **Styling**: Modify `src/app/globals.css` to change the color theme and base styles. Tailwind CSS classes are used throughout for component-level styling.
-   **AI Flows**: Add or modify flows in `src/ai/flows/`. Remember to register new flows in `src/ai/dev.ts`.
-   **Components**: Create new components in `src/components/` or extend existing ShadCN UI components.
-   **Pages**: Add new routes and pages under `src/app/`.
-   **Predefined Exercises**: Update `src/data/exercises.ts` to change or add to the default exercise library.

## Contributing

Contributions are welcome! If you'd like to contribute, please fork the repository and submit a pull request. (This is a placeholder, adapt as needed if this project becomes open source).

## License

This project is currently proprietary. (This is a placeholder, adapt as needed).
"# AithlonAI" 
