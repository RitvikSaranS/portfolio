/** The saved AI summary, loaded only when a visitor clicks the button. */
export interface AiSummary {
  summary: string;
  updatedAt: string;
}

export const AI_SUMMARY_MAX_LENGTH = 1200;
