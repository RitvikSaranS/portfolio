import { Link, Section, Text } from '@react-email/components';
import { EmailLayout, text, type Unsubscribe } from './layout.js';

export interface WelcomePayload {
  siteUrl: string;
  latestPosts: { title: string; url: string; excerpt: string }[];
  unsubscribe: Unsubscribe;
}

export const welcomeSubject = () => "You're subscribed";

export function WelcomeEmail({ siteUrl, latestPosts, unsubscribe }: WelcomePayload) {
  return (
    <EmailLayout
      preview="You're in. Here's what to expect."
      reason="You're receiving this because you confirmed your subscription on ritviksaran.dev."
      unsubscribe={unsubscribe}
    >
      <Text style={text.heading}>You&apos;re subscribed</Text>
      <Text style={text.body}>
        You&apos;ll get a short email when I publish something new: the title, a TL;DR and a link.
        No tracking, no spam, and you can leave any time.
      </Text>
      {latestPosts.length > 0 && (
        <Section>
          <Text style={{ ...text.body, fontWeight: 700, marginBottom: 8 }}>
            In the meantime, the latest posts:
          </Text>
          {latestPosts.map((post) => (
            <Text key={post.url} style={text.body}>
              <Link href={post.url} style={{ color: '#4f46e5', fontWeight: 600 }}>
                {post.title}
              </Link>
              <br />
              <span style={{ color: '#52525b', fontSize: 14 }}>{post.excerpt}</span>
            </Text>
          ))}
        </Section>
      )}
      <Text style={text.body}>
        Thanks,
        <br />
        Ritvik · <Link href={siteUrl}>ritviksaran.dev</Link>
      </Text>
    </EmailLayout>
  );
}
