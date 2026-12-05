import { Global, Module } from '@nestjs/common';
import { LaunchRepository } from './launch.repository.js';
import { LaunchService } from './launch.service.js';
import { WebCacheService } from './web-cache.service.js';

/** Global: publishing anywhere triggers a launch run. */
@Global()
@Module({
  providers: [LaunchService, LaunchRepository, WebCacheService],
  exports: [LaunchService],
})
export class LaunchModule {}
