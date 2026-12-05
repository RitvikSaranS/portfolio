import { Global, Module } from '@nestjs/common';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { CookiesService } from './cookies.service.js';
import { GoogleOidcService } from './google-oidc.service.js';
import { PasswordService } from './password.service.js';
import { SessionGuard } from './session.guard.js';
import { SessionsRepository } from './sessions.repository.js';
import { SessionsService } from './sessions.service.js';
import { UsersRepository } from './users.repository.js';

/** Global so @AdminOnly() (SessionGuard) works in every feature module. */
@Global()
@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    SessionsService,
    SessionsRepository,
    UsersRepository,
    PasswordService,
    GoogleOidcService,
    CookiesService,
    SessionGuard,
  ],
  exports: [SessionsService, CookiesService, SessionGuard, PasswordService],
})
export class AuthModule {}
