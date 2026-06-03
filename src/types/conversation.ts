export interface Message {
  id: string;
  session_id: string;
  role: "user" | "agent";
  content: string;
  timestamp: string;
  emotion: string | null;
  needs_escalation: boolean;
}

export interface SessionSummary {
  id: string;
  user_id: string;
  start_time: string;
  status: "active" | "resolved" | "escalated";
  preview_snippet: string;
  latest_emotion: string;
  escalation_flag: boolean;
}

export interface SessionDetails {
  session_id: string;
  status: string;
  messages: Message[];
  sentiment_trend?: string[];
  repeat_issue_count?: number;
}

export interface ChatRequest {
  session_id: string;
  user_id?: string;
  message: string;
}

export interface EscalationSummary {
  recommendation: string;
  reason: string;
}

export interface ChatResponse {
  response: string;
  emotion?: string;
  emotion_confidence?: number;
  escalation_flag?: boolean;
  repeat_issue?: boolean;
  repeat_issue_count?: number;
  escalation_summary?: EscalationSummary;
  needs_escalation?: boolean;
}
