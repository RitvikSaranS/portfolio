import { adminRequest } from '@/lib/admin/api';

/** Downloads every subscriber as CSV (the API records the export in the audit log). */
export async function GET() {
  const response = await adminRequest('/admin/subscribers/export');
  return new Response(await response.text(), {
    headers: {
      'content-type': 'text/csv; charset=utf-8',
      'content-disposition': 'attachment; filename="subscribers.csv"',
      'cache-control': 'no-store',
    },
  });
}
