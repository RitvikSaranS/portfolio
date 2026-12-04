import { Body, Controller, Get, Put } from '@nestjs/common';
import { updateProfileSchema, type Profile, type UpdateProfileInput } from '@portfolio/shared';
import { AdminOnly } from '../common/decorators/admin-only.decorator.js';
import { ProfileService } from './profile.service.js';

@Controller('profile')
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  @Get()
  get(): Promise<Profile> {
    return this.profileService.get();
  }

  @Put()
  @AdminOnly()
  update(@Body({ schema: updateProfileSchema }) input: UpdateProfileInput): Promise<Profile> {
    return this.profileService.update(input);
  }
}
