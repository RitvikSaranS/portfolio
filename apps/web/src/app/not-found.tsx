import Link from 'next/link';
import { Container } from '@/components/container';

export default function NotFound() {
  return (
    <Container className="py-24 text-center">
      <p className="text-sm font-medium text-accent">404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">Page not found</h1>
      <p className="mt-3 text-muted">
        The page you&apos;re looking for doesn&apos;t exist or was moved.
      </p>
      <Link href="/" className="mt-8 inline-block text-sm font-medium hover:text-accent">
        ← Back home
      </Link>
    </Container>
  );
}
