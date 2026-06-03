import { useState, useEffect, useCallback } from "react";
import { customerService } from "@/src/services/customerService";
import type { CustomerSummary } from "@/src/types/customer";
import { useToast } from "@/src/components/layout/ToastProvider";

export function useCustomers() {
  const [customers, setCustomers] = useState<CustomerSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchCustomers = useCallback(async () => {
    setLoading(true);
    try {
      setError(null);
      const data = await customerService.getCustomers();
      setCustomers(data || []);
    } catch (err: unknown) {
      const msg = (err as {message?: string})?.message || "Failed to load customers. Please try again.";
      toast(msg, "error");
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  return { customers, loading, error, refetch: fetchCustomers };
}
