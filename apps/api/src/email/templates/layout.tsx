import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from '@react-email/components';
import type { ReactNode } from 'react';

export const ACCENT = '#4f46e5';
export const MUTED = '#52525b';

export interface Unsubscribe {
  /** The page with an Unsubscribe button. */
  pageUrl: string;
  /** RFC 8058 one-click endpoint, used by the List-Unsubscribe header. */
  oneClickUrl: string;
}

/**
 * The shared frame: one column, readable on phones, plain enough for dark mode.
 * `reason` says why the email was received; newsletter emails add an unsubscribe link.
 */
export function EmailLayout({
  preview,
  reason,
  unsubscribe,
  children,
}: {
  preview: string;
  reason: string;
  unsubscribe?: Unsubscribe;
  children: ReactNode;
}) {
  return (
    <Html lang="en">
      <Head>
        <meta name="color-scheme" content="light dark" />
        <meta name="supported-color-schemes" content="light dark" />
      </Head>
      <Preview>{preview}</Preview>
      <Body
        style={{
          backgroundColor: '#f4f4f5',
          fontFamily: 'Helvetica, Arial, sans-serif',
          margin: 0,
          padding: '24px 0',
        }}
      >
        <Container
          style={{
            backgroundColor: '#ffffff',
            borderRadius: 12,
            maxWidth: 560,
            padding: '32px 28px',
          }}
        >
          <Text style={{ color: ACCENT, fontSize: 14, fontWeight: 700, margin: '0 0 24px' }}>
            Ritvik Saran S
          </Text>
          {children}
          <Hr style={{ borderColor: '#e4e4e7', margin: '32px 0 16px' }} />
          <Section>
            <Text style={{ color: MUTED, fontSize: 12, lineHeight: '18px', margin: 0 }}>
              {reason}
              {unsubscribe && (
                <>
                  {' '}
                  <Link
                    href={unsubscribe.pageUrl}
                    style={{ color: MUTED, textDecoration: 'underline' }}
                  >
                    Unsubscribe
                  </Link>
                  .
                </>
              )}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const text = {
  heading: {
    color: '#18181b',
    fontSize: 24,
    fontWeight: 700,
    lineHeight: '30px',
    margin: '0 0 12px',
  },
  body: { color: '#27272a', fontSize: 16, lineHeight: '26px', margin: '0 0 16px' },
  small: { color: MUTED, fontSize: 13, lineHeight: '20px', margin: '0 0 12px' },
  button: {
    backgroundColor: ACCENT,
    borderRadius: 8,
    color: '#ffffff',
    display: 'inline-block',
    fontSize: 15,
    fontWeight: 600,
    padding: '12px 20px',
    textDecoration: 'none',
  },
} as const;
