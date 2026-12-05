import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as oidc from 'openid-client';
import type { Env } from '../config/env.js';

const GOOGLE_ISSUER = new URL('https://accounts.google.com');

/** What must survive the round trip to Google, kept in a signed cookie. */
export interface OAuthFlow {
  state: string;
  nonce: string;
  verifier: string;
}

export interface GoogleIdentity {
  sub: string;
  email: string | null;
  emailVerified: boolean;
}

/**
 * Google sign-in with OpenID Connect: authorization code flow with PKCE, state and
 * nonce. openid-client verifies the ID token's signature, issuer, audience and expiry.
 */
@Injectable()
export class GoogleOidcService {
  private readonly logger = new Logger(GoogleOidcService.name);
  private configuration?: Promise<oidc.Configuration>;
  private readonly clientId?: string;
  private readonly clientSecret?: string;
  private readonly redirectUri: string;

  constructor(config: ConfigService<Env, true>) {
    this.clientId = config.get('GOOGLE_CLIENT_ID', { infer: true }) || undefined;
    this.clientSecret = config.get('GOOGLE_CLIENT_SECRET', { infer: true }) || undefined;
    this.redirectUri =
      config.get('GOOGLE_REDIRECT_URI', { infer: true }) ??
      `${config.get('SITE_ORIGIN', { infer: true })}/api/auth/google/callback`;
  }

  get enabled(): boolean {
    return Boolean(this.clientId && this.clientSecret);
  }

  private config(): Promise<oidc.Configuration> {
    this.configuration ??= oidc
      .discovery(GOOGLE_ISSUER, this.clientId!, this.clientSecret!)
      .catch((error: unknown) => {
        this.configuration = undefined; // retry discovery next time
        throw error;
      });
    return this.configuration;
  }

  async start(): Promise<{ url: string; flow: OAuthFlow }> {
    const flow: OAuthFlow = {
      state: oidc.randomState(),
      nonce: oidc.randomNonce(),
      verifier: oidc.randomPKCECodeVerifier(),
    };
    const url = oidc.buildAuthorizationUrl(await this.config(), {
      redirect_uri: this.redirectUri,
      scope: 'openid email',
      response_type: 'code',
      state: flow.state,
      nonce: flow.nonce,
      code_challenge: await oidc.calculatePKCECodeChallenge(flow.verifier),
      code_challenge_method: 'S256',
      prompt: 'select_account',
    });
    return { url: url.href, flow };
  }

  /** Exchanges the code from the callback query string; null if anything doesn't check out. */
  async finish(query: string, flow: OAuthFlow): Promise<GoogleIdentity | null> {
    try {
      const tokens = await oidc.authorizationCodeGrant(
        await this.config(),
        new URL(`${this.redirectUri}${query}`),
        {
          pkceCodeVerifier: flow.verifier,
          expectedState: flow.state,
          expectedNonce: flow.nonce,
          idTokenExpected: true,
        },
      );
      const claims = tokens.claims();
      if (!claims?.sub) return null;
      return {
        sub: claims.sub,
        email: typeof claims['email'] === 'string' ? claims['email'] : null,
        emailVerified: claims['email_verified'] === true,
      };
    } catch (error) {
      this.logger.warn(`Google sign-in failed: ${(error as Error).message}`);
      return null;
    }
  }
}
