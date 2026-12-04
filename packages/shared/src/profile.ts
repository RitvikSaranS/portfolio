import { z } from 'zod';

export const updateProfileSchema = z.object({
  name: z.string().trim().min(1).max(120),
  headline: z.string().trim().min(1).max(200),
  /** Short form: a two-line intro for the home page. */
  shortBio: z.string().trim().min(1).max(500),
  /** Long form: the full story for the About page, in Markdown. */
  longBio: z.string().default(''),
  location: z.string().trim().max(120).optional(),
  email: z.email().optional(),
  resumeUrl: z.url().optional(),
  githubUrl: z.url().optional(),
  linkedinUrl: z.url().optional(),
  twitterUrl: z.url().optional(),
  skills: z.array(z.string().trim().min(1)).default([]),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;

export interface Experience {
  company: string;
  role: string;
  summary: string;
  highlights: string[];
  startDate: string;
  endDate: string | null;
}

export interface Profile {
  name: string;
  headline: string;
  shortBio: string;
  longBio: string;
  location: string | null;
  email: string | null;
  resumeUrl: string | null;
  githubUrl: string | null;
  linkedinUrl: string | null;
  twitterUrl: string | null;
  skills: string[];
  experiences: Experience[];
}
