import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ConnectionStatus } from "@/components/layout/connection-status";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Eco Learn — An Integrated Tutoring Platform",
  description:
    "Eco Learn connects students with administrator-verified tutors and manages appointment booking end to end.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="flex min-h-full flex-col bg-brand-50/30 font-sans text-zinc-900 antialiased tracking-tight dark:bg-zinc-950 dark:text-zinc-50">
        {children}
        <ConnectionStatus />
      </body>
    </html>
  );
}
