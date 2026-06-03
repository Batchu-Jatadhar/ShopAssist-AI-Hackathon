import { useState, useEffect, useCallback } from "react";
import { conversationService } from "@/src/services/conversationService";
import type { SessionSummary, SessionDetails } from "@/src/types/conversation";
import { useToast } from "@/src/components/layout/ToastProvider";

export function useConversations() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [activeSession, setActiveSession] = useState<SessionSummary | null>(null);
  const [activeSessionDetails, setActiveSessionDetails] = useState<SessionDetails | null>(null);
  const [loadingList, setLoadingList] = useState(true);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [listError, setListError] = useState<string | null>(null);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const { toast } = useToast();

  const fetchSessions = useCallback(async () => {
    setLoadingList(true);
    try {
      setListError(null);
      const data = await conversationService.getSessions();
      setSessions(data || []);
      if (data && data.length > 0 && !activeSession) {
        setActiveSession(data[0]);
      }
    } catch (err: unknown) {
      const msg = (err as {message?: string})?.message || "Failed to load conversations.";
      toast(msg, "error");
      setListError(msg);
    } finally {
      setLoadingList(false);
    }
  }, [toast, activeSession]);

  const fetchSessionDetails = useCallback(async (sessionId: string) => {
    setLoadingDetails(true);
    try {
      setDetailsError(null);
      const data = await conversationService.getSessionDetails(sessionId);
      setActiveSessionDetails(data);
    } catch (err: unknown) {
      const msg = (err as {message?: string})?.message || "Failed to load conversation details.";
      toast(msg, "error");
      setDetailsError(msg);
    } finally {
      setLoadingDetails(false);
    }
  }, [toast]);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    if (activeSession) {
      fetchSessionDetails(activeSession.id);
    }
  }, [activeSession, fetchSessionDetails]);

  return {
    sessions,
    activeSession,
    setActiveSession,
    activeSessionDetails,
    loadingList,
    loadingDetails,
    listError,
    detailsError,
    refetchList: fetchSessions,
    refetchDetails: () => activeSession && fetchSessionDetails(activeSession.id)
  };
}
