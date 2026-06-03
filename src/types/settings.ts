export interface UserSettings {
  tone_and_persona: {
    empathy_mode: boolean;
    concise_answers: boolean;
  };
  escalation_rules: {
    frustration_threshold: number;
    fallback_email_address: string;
  };
}
