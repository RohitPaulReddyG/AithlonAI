
import type { Metadata } from 'next';
import './globals.css';
import { AppProvider } from '@/context/AppContext';
import { Toaster } from "@/components/ui/toaster";
import { AppShell } from '@/components/layout/AppShell';
import { ThemeProvider } from "@/components/theme-provider"; // Added ThemeProvider
import { Outfit, Inter } from 'next/font/google';
import { SpeedInsights } from '@vercel/speed-insights/next';

const outfit = Outfit({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  variable: '--font-outfit',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-inter',
});

export const metadata: Metadata = {
  title: 'Aithlon AI Gym',
  description: 'Your Personal AI Gym Trainer',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${outfit.variable} ${inter.variable} antialiased`}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <AppProvider>
            <AppShell>
              {children}
            </AppShell>
            <Toaster />
          </AppProvider>
        </ThemeProvider>
        <SpeedInsights />
      </body>
    </html>
  );
}
