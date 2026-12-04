import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { SiteFooter } from '@/components/site-footer';
import { SiteHeader } from '@/components/site-header';
import { getProfile } from '@/lib/content';
import { siteConfig } from '@/lib/site';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export async function generateMetadata(): Promise<Metadata> {
  const profile = await getProfile();
  const name = profile?.name ?? 'Portfolio';
  return {
    metadataBase: new URL(siteConfig.url),
    title: { default: `${name} · ${profile?.headline ?? 'Portfolio'}`, template: `%s · ${name}` },
    description: profile?.shortBio,
  };
}

export default async function RootLayout({ children }: LayoutProps<'/'>) {
  const profile = await getProfile();

  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader name={profile?.name ?? 'Portfolio'} />
        <main className="flex-1">{children}</main>
        <SiteFooter profile={profile} />
      </body>
    </html>
  );
}
