import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Instrument_Serif } from "next/font/google";

import { AuthToaster } from "@/components/auth/auth-toaster";
import { NavigationProgress } from "@/components/ui/navigation-progress";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
});

export const metadata: Metadata = {
  title: {
    default: "SHALMAD AI — AI Video & UGC Creation",
    template: "%s · SHALMAD AI",
  },
  description:
    "SHALMAD AI turns ideas, photos and products into realistic UGC videos, ads and images.",
  applicationName: "SHALMAD AI",
};

export const viewport: Viewport = {
  themeColor: "#0e0e10",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${instrumentSerif.variable} h-full antialiased`}
      suppressHydrationWarning
    >
      <body className="min-h-full flex flex-col bg-bg text-ink" suppressHydrationWarning>
        <NavigationProgress />
        <AuthToaster />
        {children}
      </body>
    </html>
  );
}
