import type { Metadata } from "next";
import { Rubik } from "next/font/google";
import { Toaster } from "react-hot-toast";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import "./globals.css";

const rubik = Rubik({
  variable: "--font-rubik",
  subsets: ["hebrew", "latin"],
});

export const metadata: Metadata = {
  title: "ניהול פרויקטים - שרברבות",
  description: "מערכת פנימית לניהול פרויקטים",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="he" dir="rtl">
      <body className={`${rubik.variable} font-sans antialiased bg-gray-50 text-gray-900 min-h-screen`}>
        <ProtectedRoute>
          {children}
        </ProtectedRoute>
        <Toaster position="bottom-center" />
      </body>
    </html>
  );
}
