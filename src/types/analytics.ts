export interface EmotionDistribution {
  [key: string]: number;
}

export interface F1ScorePerClass {
  [key: string]: number;
}

export interface AnalyticsData {
  total_conversations: number;
  average_resolution_time: number;
  escalation_rate: number;
  emotion_distribution: EmotionDistribution;
  live_accuracy_estimate: number;
  f1_score_per_class: F1ScorePerClass;
  total_sessions?: number;
  average_session_length?: number;
  positive_feedback_count?: number;
}
