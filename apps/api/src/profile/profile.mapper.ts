import type { Experience as ExperienceDto, Profile as ProfileDto } from '@portfolio/shared';
import type { Experience, Profile } from '../generated/prisma/client.js';
import { toIso } from '../common/utils/dates.js';

export function toExperienceDto(experience: Experience): ExperienceDto {
  return {
    company: experience.company,
    role: experience.role,
    summary: experience.summary,
    highlights: experience.highlights,
    startDate: experience.startDate.toISOString(),
    endDate: toIso(experience.endDate),
  };
}

export function toProfileDto(profile: Profile, experiences: Experience[]): ProfileDto {
  return {
    name: profile.name,
    headline: profile.headline,
    shortBio: profile.shortBio,
    longBio: profile.longBio,
    location: profile.location,
    email: profile.email,
    resumeUrl: profile.resumeUrl,
    githubUrl: profile.githubUrl,
    linkedinUrl: profile.linkedinUrl,
    twitterUrl: profile.twitterUrl,
    skills: profile.skills,
    experiences: experiences.map(toExperienceDto),
  };
}
