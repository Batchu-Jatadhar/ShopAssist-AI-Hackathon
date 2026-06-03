import { apiClient } from '../lib/api';
import type { SessionSummary, SessionDetails, ChatRequest, ChatResponse } from '../types/conversation';

export const conversationService = {
  async getSessions(): Promise<SessionSummary[]> {
    const { data } = await apiClient.get<any>('/sessions');
    return Array.isArray(data) ? data : (data?.sessions || data?.data || []);
  },

  async getSessionDetails(sessionId: string): Promise<SessionDetails> {
    const { data } = await apiClient.get<SessionDetails>(`/session/${sessionId}`);
    return data;
  },

  async sendMessage(payload: ChatRequest): Promise<ChatResponse> {
    const { data } = await apiClient.post<ChatResponse>('/chat', payload);
    return data;
  }
};
