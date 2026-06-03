export interface CustomerSummary {
  user_id: string;
  total_sessions: number;
  average_sentiment: string;
  escalation_count: number;
  last_active: string;
  last_seen: string;
  status: string;
  lifetime_value: string;
  tickets: number;
}
