import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ShopAssist",
  description: "Premium AI support experience",
};

import { ErrorBoundary } from "@/src/components/layout/ErrorBoundary";
import { ToastProvider } from "@/src/components/layout/ToastProvider";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <ErrorBoundary>
          <ToastProvider>
            {children}
          </ToastProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
