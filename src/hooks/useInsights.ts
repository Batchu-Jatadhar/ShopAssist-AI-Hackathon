import { useState, useEffect, useCallback } from "react";
import { insightsService } from "@/src/services/insightsService";
import type { AnalyticsData } from "@/src/types/analytics";
import { useToast } from "@/src/components/layout/ToastProvider";

export function useInsights() {
  const [analytics, setAnalytics] = useState<AnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchAnalytics = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const data = await insightsService.getAnalytics();
      setAnalytics(data);
    } catch (err: unknown) {
      const msg = (err as {message?: string})?.message || "Failed to load insights.";
      toast(msg, "error");
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchAnalytics();
  }, [fetchAnalytics]);

  return { analytics, loading, error, refetch: fetchAnalytics };
}
