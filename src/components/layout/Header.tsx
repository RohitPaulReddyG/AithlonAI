
"use client";

import { SidebarTrigger } from "@/components/ui/sidebar";
import { Dumbbell } from "lucide-react";
import Link from "next/link";
import { useAppContext } from "@/context/AppContext";
import { ThemeToggle } from "@/components/theme-toggle"; // Added ThemeToggle

export function Header() {
  const { currentUser } = useAppContext(); 

  if (!currentUser) { 
    return null; 
  }

  return (
    <header className="sticky top-0 z-40 w-full border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 shadow-sm">
      <div className="container flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
        {/* Left section: Trigger and Logo */}
        <div className="flex items-center gap-3"> {/* Adjusted gap */}
          <SidebarTrigger /> {/* Always visible to toggle sidebar */}
          <Link href="/dashboard" className="flex items-center space-x-2">
            <Dumbbell className="h-6 w-6 text-primary" />
            {/* Responsive text for the brand name */}
            <span className="font-bold text-lg text-foreground hidden sm:inline">Aithlon AI Gym</span>
            <span className="font-bold text-lg text-foreground sm:hidden">Aithlon</span> {/* Shorter name for smaller screens */}
          </Link>
        </div>

        {/* Right section (for future user profile button / theme toggle) */}
        <div className="flex items-center space-x-2">
          <ThemeToggle /> {/* Added ThemeToggle component */}
        </div>
      </div>
    </header>
  );
}
