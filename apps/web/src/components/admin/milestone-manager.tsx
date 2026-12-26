'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { MILESTONE_KIND_LABELS, type Milestone, type MilestoneKind } from '@portfolio/shared';
import {
  createMilestone,
  deleteMilestone,
  updateMilestone,
  type ActionResult,
} from '@/lib/admin/actions';
import { Button, Field, Notice, inputClass } from './ui';

const KINDS = Object.entries(MILESTONE_KIND_LABELS) as [MilestoneKind, string][];

interface Draft {
  date: string;
  kind: MilestoneKind;
  title: string;
  description: string;
  url: string;
}

const EMPTY: Draft = { date: '', kind: 'OTHER', title: '', description: '', url: '' };

function toDraft(milestone: Milestone): Draft {
  return { ...milestone, url: milestone.url ?? '' };
}

function toInput(draft: Draft) {
  return {
    date: new Date(`${draft.date}T00:00:00Z`),
    kind: draft.kind,
    title: draft.title,
    description: draft.description,
    url: draft.url.trim() || null,
  };
}

function formatDay(day: string): string {
  return new Date(`${day}T00:00:00Z`).toLocaleDateString('en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

/** Add, edit and delete the dated milestones shown on the Journey page. */
export function MilestoneManager({ milestones }: { milestones: Milestone[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<number | null>(null);

  function run(action: () => Promise<ActionResult<unknown>>, after?: () => void) {
    startTransition(async () => {
      setError(null);
      const result = await action();
      if (!result.ok) return setError(result.error);
      after?.();
      router.refresh();
    });
  }

  return (
    <div className="flex flex-col gap-8">
      {error && <Notice>{error}</Notice>}
      <section className="rounded-lg border border-border p-4">
        <h2 className="mb-4 text-sm font-semibold">Add a milestone</h2>
        <MilestoneForm
          key={milestones.length}
          initial={EMPTY}
          submitLabel="Add"
          pending={pending}
          onSubmit={(draft) => run(() => createMilestone(toInput(draft)))}
        />
      </section>

      {milestones.length === 0 ? (
        <p className="text-sm text-muted">
          No milestones yet. Add promotions, awards, talks, certifications or launches: they appear
          on the Journey page next to your projects and posts.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-lg border border-border">
          {milestones.map((milestone) => (
            <li key={milestone.id} className="p-4">
              {editing === milestone.id ? (
                <MilestoneForm
                  initial={toDraft(milestone)}
                  submitLabel="Save"
                  pending={pending}
                  onCancel={() => setEditing(null)}
                  onSubmit={(draft) =>
                    run(
                      () => updateMilestone(milestone.id, toInput(draft)),
                      () => setEditing(null),
                    )
                  }
                />
              ) : (
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-mono text-xs text-muted">
                      {formatDay(milestone.date)} · {MILESTONE_KIND_LABELS[milestone.kind]}
                    </p>
                    <p className="font-medium">{milestone.title}</p>
                    {milestone.description && (
                      <p className="mt-1 text-sm text-muted">{milestone.description}</p>
                    )}
                    {milestone.url && (
                      <p className="mt-1 truncate text-xs text-accent">{milestone.url}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => setEditing(milestone.id)}>Edit</Button>
                    <Button
                      variant="danger"
                      disabled={pending}
                      onClick={() =>
                        window.confirm(`Delete "${milestone.title}"?`) &&
                        run(() => deleteMilestone(milestone.id))
                      }
                    >
                      Delete
                    </Button>
                  </div>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function MilestoneForm({
  initial,
  submitLabel,
  pending,
  onSubmit,
  onCancel,
}: {
  initial: Draft;
  submitLabel: string;
  pending: boolean;
  onSubmit: (draft: Draft) => void;
  onCancel?: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  const set = <K extends keyof Draft>(key: K, value: Draft[K]) =>
    setDraft((current) => ({ ...current, [key]: value }));

  return (
    <form
      className="grid gap-4 sm:grid-cols-[10rem_10rem_1fr]"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit(draft);
      }}
    >
      <Field label="Date">
        <input
          type="date"
          required
          value={draft.date}
          onChange={(event) => set('date', event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Kind">
        <select
          value={draft.kind}
          onChange={(event) => set('kind', event.target.value as MilestoneKind)}
          className={inputClass}
        >
          {KINDS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Title">
        <input
          required
          maxLength={120}
          placeholder="e.g. Promoted to Software Engineer (L4)"
          value={draft.title}
          onChange={(event) => set('title', event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Description" hint="Optional, one or two sentences." className="sm:col-span-2">
        <textarea
          rows={2}
          maxLength={500}
          value={draft.description}
          onChange={(event) => set('description', event.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label="Link" hint="Optional: a certificate, talk video or announcement.">
        <input
          type="url"
          placeholder="https://"
          value={draft.url}
          onChange={(event) => set('url', event.target.value)}
          className={inputClass}
        />
      </Field>
      <div className="flex gap-2 sm:col-span-3">
        <Button type="submit" variant="primary" disabled={pending}>
          {submitLabel}
        </Button>
        {onCancel && (
          <Button type="button" onClick={onCancel}>
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}
