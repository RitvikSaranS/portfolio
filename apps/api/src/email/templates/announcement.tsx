import { Button, Img, Section, Text } from '@react-email/components';
import { EmailLayout, text, type Unsubscribe } from './layout.js';

/** A new post or project going live (spec 001, 7.4). A teaser, never the full article. */
export interface AnnouncementPayload {
  kind: 'post' | 'project';
  title: string;
  /** The post's TL;DR, or the project's summary. */
  teaser: string;
  url: string;
  /** "6 min read · Part 2 of 3", or "Professional · TeamLease". */
  meta: string;
  categories: string[];
  highlights: string[];
  cover: { url: string; alt: string } | null;
  /** Set for the owner's test send. */
  test?: boolean;
  unsubscribe?: Unsubscribe;
}

export const announcementSubject = (payload: AnnouncementPayload) =>
  `${payload.test ? '[TEST] ' : ''}${payload.kind === 'project' ? 'New project: ' : ''}${payload.title}`;

export function AnnouncementEmail(payload: AnnouncementPayload) {
  const { kind, title, teaser, url, meta, categories, highlights, cover, test, unsubscribe } =
    payload;
  return (
    <EmailLayout
      preview={teaser}
      reason={
        test
          ? 'This is a test send to you only; subscribers did not receive it.'
          : "You're receiving this because you subscribed to new posts and projects on ritviksaran.dev."
      }
      unsubscribe={unsubscribe}
    >
      {cover && (
        <Img
          src={cover.url}
          alt={cover.alt}
          width="504"
          style={{ borderRadius: 8, marginBottom: 20, maxWidth: '100%' }}
        />
      )}
      <Text style={{ ...text.small, marginBottom: 6 }}>{meta}</Text>
      <Text style={text.heading}>{title}</Text>
      <Section
        style={{
          backgroundColor: '#f4f4f5',
          borderRadius: 8,
          marginBottom: 16,
          padding: '4px 16px',
        }}
      >
        <Text
          style={{
            ...text.small,
            color: '#4f46e5',
            fontWeight: 700,
            marginTop: 12,
            marginBottom: 4,
          }}
        >
          {kind === 'post' ? 'TL;DR' : 'In short'}
        </Text>
        <Text style={text.body}>{teaser}</Text>
      </Section>
      {highlights.length > 0 && (
        <Section style={{ marginBottom: 8 }}>
          {highlights.map((highlight) => (
            <Text key={highlight} style={{ ...text.body, margin: '0 0 6px' }}>
              ✓ {highlight}
            </Text>
          ))}
        </Section>
      )}
      {categories.length > 0 && <Text style={text.small}>{categories.join(' · ')}</Text>}
      <Button href={url} style={{ ...text.button, marginTop: 8 }}>
        {kind === 'post' ? 'Read the post' : 'See the project'}
      </Button>
      <Text style={{ ...text.body, marginTop: 24 }}>— Ritvik</Text>
    </EmailLayout>
  );
}
