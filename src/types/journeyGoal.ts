/** From Kimi analysis of the user's own-words goal */
export type GoalSentiment =
  | 'hopeful'
  | 'motivated'
  | 'neutral'
  | 'uncertain'
  | 'anxious'
  | 'frustrated';

export interface WeightGoalInsights {
  summary: string;
  sentiment: GoalSentiment;
  sentimentConfidence: number;
  tailoringHints: string[];
  analyzedAt: string;
}
