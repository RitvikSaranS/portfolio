'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState, useTransition, type ReactNode } from 'react';
import type { AdminPost, AdminProject, PublishAction } from '@portfolio/shared';
import { changeVisibility, deleteContent, saveContent } from '@/lib/admin/actions';
import { PublishPanel } from './publish-panel';
import { Button, Notice } from './ui';
import { useAutosave } from './use-autosave';

type Entity = 'projects' | 'posts';
type RecordOf<E extends Entity> = E extends 'projects' ? AdminProject : AdminPost;

export type SetValue<V> = <K extends keyof V>(key: K, value: V[K]) => void;

/**
 * Everything the project and post editors share: the values, saving, autosave,
 * publishing and deleting. The editors supply the fields.
 */
export function ContentEditor<E extends Entity, V extends object>({
  entity,
  record: initialRecord,
  initialValues,
  toInput,
  deleteWarning,
  fields,
  sidebar,
  toolbar,
}: {
  entity: E;
  record: RecordOf<E> | null;
  initialValues: V;
  toInput: (values: V) => Record<string, unknown>;
  deleteWarning?: string;
  fields: (values: V, set: SetValue<V>) => ReactNode;
  sidebar: (values: V, set: SetValue<V>) => ReactNode;
  toolbar?: (values: V, record: RecordOf<E> | null) => ReactNode;
}) {
  const router = useRouter();
  const [record, setRecord] = useState(initialRecord);
  const [values, setValues] = useState(initialValues);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const autosave = useAutosave(
    `admin:${entity}:${record?.id ?? 'new'}`,
    values,
    dirty,
    record?.updatedAt ?? null,
  );

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  const set: SetValue<V> = (key, value) => {
    setValues((current) => ({ ...current, [key]: value }));
    setDirty(true);
    setNotice(null);
  };

  /** Saves the fields; returns the saved record, or null if it failed. */
  async function save(): Promise<RecordOf<E> | null> {
    setError(null);
    const result = await saveContent(entity, record?.id ?? null, toInput(values));
    if (!result.ok) {
      setError(result.error);
      return null;
    }
    setRecord(result.data as RecordOf<E>);
    setDirty(false);
    autosave.clear();
    if (!record) router.replace(`/admin/${entity}/${result.data.id}`);
    return result.data as RecordOf<E>;
  }

  function onSave() {
    startTransition(async () => {
      if (await save()) setNotice('Saved.');
    });
  }

  function onAction(action: PublishAction) {
    startTransition(async () => {
      const saved = dirty || !record ? await save() : record;
      if (!saved) return;
      const result = await changeVisibility(entity, saved.id, action);
      if (!result.ok) return setError(result.error);
      setRecord(result.data as RecordOf<E>);
      setNotice(
        action.action === 'publish'
          ? 'Published.'
          : action.action === 'schedule'
            ? 'Scheduled.'
            : 'Moved to drafts.',
      );
    });
  }

  function onDelete() {
    if (!record) return;
    const question = `Delete "${record.title}"? This can't be undone.${deleteWarning ? `\n\n${deleteWarning}` : ''}`;
    if (!window.confirm(question)) return;
    startTransition(async () => {
      const result = await deleteContent(entity, record.id);
      if (!result.ok) return setError(result.error);
      autosave.clear();
      router.push(`/admin/${entity}`);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      {autosave.recovered && (
        <div className="flex flex-wrap items-center gap-3 rounded-md border border-amber-500/40 bg-amber-500/5 px-3 py-2 text-sm">
          <span>
            You have unsaved changes from {new Date(autosave.recovered.savedAt).toLocaleString()}.
          </span>
          <Button
            onClick={() => {
              setValues(autosave.recovered!.values);
              setDirty(true);
              autosave.dismiss();
            }}
          >
            Restore
          </Button>
          <Button onClick={autosave.clear}>Discard</Button>
        </div>
      )}
      {error && <Notice>{error}</Notice>}
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <form
          className="flex min-w-0 flex-col gap-5"
          onSubmit={(event) => {
            event.preventDefault();
            onSave();
          }}
        >
          {fields(values, set)}
          <div className="sticky bottom-0 flex flex-wrap items-center gap-3 border-t border-border bg-background py-3">
            <Button type="submit" variant="primary" disabled={pending}>
              {pending ? 'Saving…' : record ? 'Save' : 'Save draft'}
            </Button>
            {toolbar?.(values, record)}
            <span role="status" className="text-xs text-muted">
              {dirty ? 'Unsaved changes (kept in this browser)' : notice}
            </span>
          </div>
        </form>
        <aside className="flex flex-col gap-6">
          <PublishPanel
            entity={entity}
            id={record?.id ?? null}
            state={record?.state ?? null}
            publishedAt={record?.publishedAt ?? null}
            launchedAt={record?.launchedAt ?? null}
            busy={pending}
            onAction={onAction}
            onDelete={onDelete}
          />
          {sidebar(values, set)}
        </aside>
      </div>
    </div>
  );
}
