
"use client";

import type { ReactNode } from "react";
import {
  SidebarProvider,
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarInset,
} from "@/components/ui/sidebar";
import { Dumbbell, UserCircle, LayoutDashboard, ListChecks, BookOpenText, LogIn, LogOut, UserPlus, History, ListPlus } from "lucide-react"; // Added History, ListPlus
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation"; 
import { Header } from "./Header";
import { useAppContext } from "@/context/AppContext";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, requiresAuth: true, requiresOnboarding: true },
  { href: "/log-workout", label: "Log Workout", icon: ListChecks, requiresAuth: true, requiresOnboarding: true },
  { href: "/exercises", label: "Exercise Library", icon: BookOpenText, requiresAuth: true, requiresOnboarding: false },
  { href: "/manage-exercises", label: "My Exercises", icon: ListPlus, requiresAuth: true, requiresOnboarding: true }, // New item
  { href: "/history", label: "History", icon: History, requiresAuth: true, requiresOnboarding: true },
  { href: "/feedback", label: "AI Coach", icon: UserCircle, requiresAuth: true, requiresOnboarding: true }, 
  { href: "/onboarding", label: "Profile", icon: UserCircle, requiresAuth: true, requiresOnboarding: false }, 
];

const publicNavItems = [
    { href: "/login", label: "Login", icon: LogIn },
    { href: "/signup", label: "Sign Up", icon: UserPlus },
];

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { currentUser, isOnboarded, signOutUser, authLoading } = useAppContext();

  const showFullAppLayout = currentUser && (isOnboarded || pathname === '/onboarding' || pathname === '/history' || pathname === '/manage-exercises'); 
  const isAuthPage = pathname === '/login' || pathname === '/signup';

  const handleSignOut = async () => {
    await signOutUser();
    router.push('/login');
  };
  
  if (authLoading && !isAuthPage) { 
    return (
      <div className="flex items-center justify-center min-h-screen bg-background">
        <Dumbbell className="h-12 w-12 text-primary animate-bounce" />
      </div>
    );
  }


  return (
    <SidebarProvider defaultOpen={true}>
      <div className="flex min-h-screen w-full">
        {showFullAppLayout && !isAuthPage && (
          <Sidebar collapsible="icon" className="border-r shadow-lg bg-sidebar/90 backdrop-blur-lg">
            <SidebarHeader className="p-4">
              <Link href="/dashboard" className="flex items-center gap-2 group">
                <Dumbbell className="h-8 w-8 text-primary group-hover:animate-pulse" />
                <span className="text-xl font-semibold text-primary group-data-[collapsible=icon]:hidden">
                  Aithlon
                </span>
              </Link>
            </SidebarHeader>
            <SidebarContent className="p-2">
              <SidebarMenu>
                {navItems.map((item) => {
                  if (item.requiresAuth && !currentUser) return null;
                  if (item.requiresOnboarding && !isOnboarded && 
                      pathname !== '/onboarding' && item.href !== '/onboarding' && 
                      pathname !== '/manage-exercises' && item.href !== '/manage-exercises') return null; // Adjust condition for manage-exercises too if needed
                  
                  return (
                    <SidebarMenuItem key={item.href}>
                      <Link href={item.href} legacyBehavior passHref>
                        <SidebarMenuButton
                          isActive={pathname === item.href || (item.href === "/dashboard" && pathname==="/")}
                          tooltip={{children: item.label, side: "right"}}
                          className="w-full justify-start text-sidebar-foreground transition-all duration-300 hover:scale-[1.03] hover:bg-sidebar-accent hover:text-sidebar-accent-foreground data-[active=true]:bg-sidebar-primary data-[active=true]:text-sidebar-primary-foreground data-[active=true]:shadow-md data-[active=true]:shadow-primary/25"
                        >
                          <item.icon className="h-5 w-5" />
                          <span className="group-data-[collapsible=icon]:hidden">{item.label}</span>
                        </SidebarMenuButton>
                      </Link>
                    </SidebarMenuItem>
                  );
                })}
              </SidebarMenu>
            </SidebarContent>
            <SidebarFooter className="p-2 border-t border-sidebar-border">
              <SidebarMenuButton 
                onClick={handleSignOut}
                tooltip={{children: "Logout", side: "right"}} 
                className="w-full justify-start text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              >
                <LogOut className="h-5 w-5" />
                <span className="group-data-[collapsible=icon]:hidden">Logout</span>
              </SidebarMenuButton>
            </SidebarFooter>
          </Sidebar>
        )}
        
        <SidebarInset className={`flex flex-col flex-1 overflow-y-auto ${isAuthPage ? 'bg-gradient-to-br from-background to-muted/30' : 'bg-background'}`}>
          {(showFullAppLayout || isAuthPage) && !isAuthPage && <Header />} 
          <main className={`flex-1 ${ (showFullAppLayout && !isAuthPage) ? 'p-4 md:p-6 lg:p-8' : ''}`}>
            {children}
          </main>
        </SidebarInset>
      </div>
    </SidebarProvider>
  );
}
