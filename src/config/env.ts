export const env = {
  NEXT_PUBLIC_API_URL: process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000",
  NEXT_PUBLIC_API_KEY: process.env.NEXT_PUBLIC_API_KEY || "your_api_key_here",
} as const;

// Optional: Validate required client-side environment variables at runtime
if (typeof window !== "undefined") {
  if (!env.NEXT_PUBLIC_API_URL) {
    console.warn("NEXT_PUBLIC_API_URL is missing. API calls may fail.");
  }
}
