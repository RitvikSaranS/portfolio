import type { AuditEntry, Me, Paginated, SessionInfo } from '@portfolio/shared';
import { PasswordForm, SessionList } from '@/components/admin/security';
import { Pager } from '@/components/admin/content-table';
import { AdminPageHeader, formatDateTime } from '@/components/admin/ui';
import { adminFetch } from '@/lib/admin/api';
import { firstParam } from '@/lib/admin/queries';

export const metadata = { title: 'Security' };

export default async function SecurityPage({ searchParams }: PageProps<'/admin/security'>) {
  const page = firstParam((await searchParams).page) ?? '1';
  const [me, sessions, audit] = await Promise.all([
    adminFetch<Me>('/auth/me'),
    adminFetch<SessionInfo[]>('/auth/sessions'),
    adminFetch<Paginated<AuditEntry>>(`/admin/audit-log?limit=25&page=${encodeURIComponent(page)}`),
  ]);

  return (
    <>
      <AdminPageHeader title="Security" />
      <div className="flex flex-col gap-10">
        <section>
          <h2 className="mb-1 font-semibold">Sign-in</h2>
          <p className="text-sm text-muted">
            {me.googleLinked ? 'Google sign-in is linked.' : 'Google sign-in is not linked yet.'}{' '}
            Password sign-ins send an alert to {me.email}.
          </p>
        </section>
        <section>
          <h2 className="mb-3 font-semibold">Where you&apos;re signed in</h2>
          <SessionList sessions={sessions} />
        </section>
        <section className="max-w-md">
          <h2 className="mb-3 font-semibold">Change password</h2>
          <PasswordForm />
        </section>
        <section>
          <h2 className="mb-3 font-semibold">Activity</h2>
          <div className="overflow-x-auto rounded-lg border border-border">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border text-xs text-muted">
                <tr>
                  <th className="px-4 py-2 font-medium">When</th>
                  <th className="px-4 py-2 font-medium">What</th>
                  <th className="px-4 py-2 font-medium">From</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {audit.items.map((entry) => (
                  <tr key={entry.id}>
                    <td className="px-4 py-2 whitespace-nowrap text-muted">
                      {formatDateTime(entry.createdAt)}
                    </td>
                    <td className="px-4 py-2">
                      <span className="font-mono text-xs">{entry.action}</span>
                      {entry.entity && (
                        <span className="text-muted">
                          {' '}
                          {entry.entity}
                          {entry.entityId ? ` #${entry.entityId}` : ''}
                        </span>
                      )}
                    </td>
                    <td
                      className="max-w-xs truncate px-4 py-2 text-xs text-muted"
                      title={entry.userAgent ?? undefined}
                    >
                      {entry.ip ?? (entry.action === 'LAUNCHED' ? 'system' : '—')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager
            basePath="/admin/security"
            page={audit.page}
            totalPages={audit.totalPages}
            params={{}}
          />
        </section>
      </div>
    </>
  );
}
