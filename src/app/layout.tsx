import type { Metadata } from "next";
import { Suspense } from "react";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ScheduleStoreProvider } from "@/components/ScheduleStoreProvider";
import { AttendanceStoreProvider } from "@/components/AttendanceStoreProvider";
import { BrowserSyncStoreProvider } from "@/components/BrowserSyncStoreProvider";
import { AuthProvider } from "@/components/AuthProvider";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });
export const metadata: Metadata = {
  title: "Hinthar Education Dashboard",
  description: "Hinthar Education SMS Administration",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <AuthProvider>
            <BrowserSyncStoreProvider>
              <ScheduleStoreProvider>
                <AttendanceStoreProvider>{children}</AttendanceStoreProvider>
              </ScheduleStoreProvider>
            </BrowserSyncStoreProvider>
          </AuthProvider>
        </Suspense>
      </body>
    </html>
  );
}