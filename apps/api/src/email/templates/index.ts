import { render } from '@react-email/render';
import { createElement, type ReactElement } from 'react';
import {
  AnnouncementEmail,
  announcementSubject,
  type AnnouncementPayload,
} from './announcement.js';
import { ConfirmEmail, confirmSubject, type ConfirmPayload } from './confirm.js';
import type { Unsubscribe } from './layout.js';
import { SigninAlertEmail, signinAlertSubject, type SigninAlertPayload } from './signin-alert.js';
import { WelcomeEmail, welcomeSubject, type WelcomePayload } from './welcome.js';

/** Every email the site sends, with the data each one needs (stored in the outbox). */
export interface EmailPayloads {
  confirm: ConfirmPayload;
  welcome: WelcomePayload;
  'new-post': AnnouncementPayload;
  'new-project': AnnouncementPayload;
  test: AnnouncementPayload;
  'signin-alert': SigninAlertPayload;
}
export type EmailTemplate = keyof EmailPayloads;

export interface RenderedEmail {
  subject: string;
  html: string;
  text: string;
  /** For newsletter emails: List-Unsubscribe headers (RFC 8058). */
  unsubscribe?: Unsubscribe;
}

const TEMPLATES: {
  [T in EmailTemplate]: {
    subject: (payload: EmailPayloads[T]) => string;
    element: (payload: EmailPayloads[T]) => ReactElement;
  };
} = {
  confirm: { subject: confirmSubject, element: (payload) => createElement(ConfirmEmail, payload) },
  welcome: { subject: welcomeSubject, element: (payload) => createElement(WelcomeEmail, payload) },
  'new-post': {
    subject: announcementSubject,
    element: (payload) => createElement(AnnouncementEmail, payload),
  },
  'new-project': {
    subject: announcementSubject,
    element: (payload) => createElement(AnnouncementEmail, payload),
  },
  test: {
    subject: announcementSubject,
    element: (payload) => createElement(AnnouncementEmail, payload),
  },
  'signin-alert': {
    subject: signinAlertSubject,
    element: (payload) => createElement(SigninAlertEmail, payload),
  },
};

export function isEmailTemplate(value: string): value is EmailTemplate {
  return value in TEMPLATES;
}

/** HTML and plain-text versions of one email. */
export async function renderEmail<T extends EmailTemplate>(
  template: T,
  payload: EmailPayloads[T],
): Promise<RenderedEmail> {
  const definition = TEMPLATES[template];
  const element = definition.element(payload);
  const [html, text] = await Promise.all([render(element), render(element, { plainText: true })]);
  const unsubscribe = (payload as { unsubscribe?: Unsubscribe }).unsubscribe;
  return { subject: definition.subject(payload), html, text, unsubscribe };
}
