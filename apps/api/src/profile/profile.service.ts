import { Injectable, NotFoundException } from '@nestjs/common';
import type { Profile, UpdateProfileInput } from '@portfolio/shared';
import { toProfileDto } from './profile.mapper.js';
import { ProfileRepository } from './profile.repository.js';

@Injectable()
export class ProfileService {
  constructor(private readonly profiles: ProfileRepository) {}

  async get(): Promise<Profile> {
    const [profile, experiences] = await Promise.all([
      this.profiles.findProfile(),
      this.profiles.findExperiences(),
    ]);
    if (!profile) {
      throw new NotFoundException('Profile has not been set up yet. Run the seed script.');
    }
    return toProfileDto(profile, experiences);
  }

  async update(input: UpdateProfileInput): Promise<Profile> {
    const [profile, experiences] = await Promise.all([
      this.profiles.upsertProfile(input),
      this.profiles.findExperiences(),
    ]);
    return toProfileDto(profile, experiences);
  }
}
