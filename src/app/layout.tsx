import type { Metadata } from "next";
import { Suspense } from "react";
import { Merriweather } from "next/font/google";
import "./globals.css";
import { ScheduleStoreProvider } from "@/components/ScheduleStoreProvider";
import { AttendanceStoreProvider } from "@/components/AttendanceStoreProvider";
import { BrowserSyncStoreProvider } from "@/components/BrowserSyncStoreProvider";
import { AuthProvider } from "@/components/AuthProvider";

const merriweather = Merriweather({
  variable: "--font-merriweather",
  subsets: ["latin"],
  weight: ["400", "700"],
});

export const metadata: Metadata = {
  title: "Hinthar Education",
  description: "Hinthar Education School Management System",
  icons: {
    icon: "/hinthar-logo-mark.png",
    shortcut: "/hinthar-logo-mark.png",
    apple: "/hinthar-logo-mark.png",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${merriweather.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col font-sans">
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
