'use client';

import { useRouter } from 'next/navigation';
import { useTransition } from 'react';
import { deleteSubscriber } from '@/lib/admin/actions';
import { Button } from './ui';

export function DeleteSubscriberButton({ id, email }: { id: number; email: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  return (
    <Button
      variant="danger"
      className="!py-1 text-xs"
      disabled={pending}
      onClick={() => {
        if (
          !window.confirm(
            `Delete ${email} completely? If they subscribe again, they'll confirm again.`,
          )
        )
          return;
        startTransition(async () => {
          await deleteSubscriber(id);
          router.refresh();
        });
      }}
    >
      Delete
    </Button>
  );
}
