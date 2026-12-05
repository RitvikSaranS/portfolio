import Link from 'next/link';
import type {
  AdminEmail,
  AdminSubscriber,
  Paginated,
  SubscriberCounts,
  SubscriberStatus,
} from '@portfolio/shared';
import { Pager } from '@/components/admin/content-table';
import { DeleteSubscriberButton } from '@/components/admin/subscribers';
import { AdminPageHeader, buttonClass, formatDateTime, inputClass } from '@/components/admin/ui';
import { adminFetch } from '@/lib/admin/api';
import { firstParam } from '@/lib/admin/queries';

export const metadata = { title: 'Subscribers' };

const STATUSES: { label: string; value?: SubscriberStatus }[] = [
  { label: 'All' },
  { label: 'Active', value: 'ACTIVE' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Unsubscribed', value: 'UNSUBSCRIBED' },
];

const EMAIL_STATUS_STYLES: Record<AdminEmail['status'], string> = {
  QUEUED: 'text-amber-700 dark:text-amber-400',
  SENT: 'text-emerald-700 dark:text-emerald-400',
  FAILED: 'text-red-600 dark:text-red-400',
};

export default async function SubscribersPage({ searchParams }: PageProps<'/admin/subscribers'>) {
  const query = await searchParams;
  const status = STATUSES.find((item) => item.value === firstParam(query.status))?.value;
  const q = firstParam(query.q);
  const page = firstParam(query.page) ?? '1';
  const params = new URLSearchParams({ limit: '25', page });
  if (status) params.set('status', status);
  if (q) params.set('q', q);

  const [counts, subscribers, emails] = await Promise.all([
    adminFetch<SubscriberCounts>('/admin/subscribers/counts'),
    adminFetch<Paginated<AdminSubscriber>>(`/admin/subscribers?${params}`),
    adminFetch<Paginated<AdminEmail>>('/admin/emails?limit=15'),
  ]);

  return (
    <>
      <AdminPageHeader
        title="Subscribers"
        description={`${counts.active} active · ${counts.pending} waiting for confirmation · ${counts.unsubscribed} unsubscribed`}
        actions={
          <a href="/admin/subscribers/export" className={buttonClass()}>
            Export CSV
          </a>
        }
      />
      <div className="flex flex-wrap items-start justify-between gap-4">
        <nav aria-label="Filter by status" className="mb-4 flex gap-1 text-sm">
          {STATUSES.map((item) => (
            <Link
              key={item.label}
              href={item.value ? `/admin/subscribers?status=${item.value}` : '/admin/subscribers'}
              aria-current={item.value === status ? 'page' : undefined}
              className={`rounded-md px-3 py-1 ${item.value === status ? 'bg-accent/10 font-medium text-accent' : 'text-muted hover:text-foreground'}`}
            >
              {item.label}
            </Link>
          ))}
        </nav>
        <form className="mb-4">
          {status && <input type="hidden" name="status" value={status} />}
          <input
            type="search"
            name="q"
            defaultValue={q}
            placeholder="Search emails"
            aria-label="Search emails"
            className={`${inputClass} w-56`}
          />
        </form>
      </div>
      {subscribers.items.length === 0 ? (
        <p className="text-sm text-muted">No subscribers here yet.</p>
      ) : (
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">Signed up</th>
                <th className="px-4 py-2 font-medium">Confirmed</th>
                <th className="px-4 py-2 font-medium">
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {subscribers.items.map((subscriber) => (
                <tr key={subscriber.id}>
                  <td className="px-4 py-2">{subscriber.email}</td>
                  <td className="px-4 py-2 text-xs capitalize">
                    {subscriber.status.toLowerCase()}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted">
                    {formatDateTime(subscriber.consentAt)}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted">
                    {formatDateTime(subscriber.confirmedAt)}
                  </td>
                  <td className="px-4 py-2 text-right">
                    <DeleteSubscriberButton id={subscriber.id} email={subscriber.email} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pager
        basePath="/admin/subscribers"
        page={subscribers.page}
        totalPages={subscribers.totalPages}
        params={{ status, q }}
      />

      <section className="mt-12">
        <h2 className="mb-1 font-semibold">Recent emails</h2>
        <p className="mb-3 text-sm text-muted">
          Failed sends are retried after 1 m, 5 m, 30 m, 2 h and 12 h.
        </p>
        <div className="overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs text-muted">
              <tr>
                <th className="px-4 py-2 font-medium">To</th>
                <th className="px-4 py-2 font-medium">Email</th>
                <th className="px-4 py-2 font-medium">Status</th>
                <th className="px-4 py-2 font-medium">When</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {emails.items.map((email) => (
                <tr key={email.id}>
                  <td className="px-4 py-2">{email.to}</td>
                  <td className="px-4 py-2 font-mono text-xs">{email.template}</td>
                  <td
                    className={`px-4 py-2 text-xs ${EMAIL_STATUS_STYLES[email.status]}`}
                    title={email.lastError ?? undefined}
                  >
                    {email.status.toLowerCase()}
                    {email.attempts > 1 && ` (${email.attempts} tries)`}
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted">
                    {formatDateTime(email.sentAt ?? email.createdAt)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
