import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Experience, Prisma, Profile } from '../generated/prisma/client.js';

/** The profile is a single row; its id is always this value. */
export const PROFILE_ID = 1;

@Injectable()
export class ProfileRepository {
  constructor(private readonly prisma: PrismaService) {}

  findProfile(): Promise<Profile | null> {
    return this.prisma.profile.findUnique({ where: { id: PROFILE_ID } });
  }

  findExperiences(): Promise<Experience[]> {
    return this.prisma.experience.findMany({ orderBy: { startDate: 'desc' } });
  }

  upsertProfile(data: Omit<Prisma.ProfileCreateInput, 'id'>): Promise<Profile> {
    return this.prisma.profile.upsert({
      where: { id: PROFILE_ID },
      create: { id: PROFILE_ID, ...data },
      update: data,
    });
  }
}
