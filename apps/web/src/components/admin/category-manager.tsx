'use client';

import { useRouter } from 'next/navigation';
import { useState, useTransition } from 'react';
import { CATEGORY_GROUP_LABELS, type AdminCategory, type CategoryGroup } from '@portfolio/shared';
import {
  createCategory,
  deleteCategory,
  mergeCategory,
  updateCategory,
  type ActionResult,
} from '@/lib/admin/actions';
import { Button, Notice, inputClass } from './ui';

const GROUPS = Object.entries(CATEGORY_GROUP_LABELS) as [CategoryGroup, string][];

export function CategoryManager({ categories }: { categories: AdminCategory[] }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [name, setName] = useState('');
  const [group, setGroup] = useState<CategoryGroup>('OTHER');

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
    <div className="flex flex-col gap-6">
      {error && <Notice>{error}</Notice>}
      <form
        className="flex flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault();
          run(
            () => createCategory({ name, group }),
            () => setName(''),
          );
        }}
      >
        <input
          required
          placeholder="New technology, e.g. Kafka"
          aria-label="Name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={`${inputClass} w-64`}
        />
        <select
          aria-label="Group"
          value={group}
          onChange={(event) => setGroup(event.target.value as CategoryGroup)}
          className={`${inputClass} w-40`}
        >
          {GROUPS.map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <Button type="submit" variant="primary" disabled={pending}>
          Add
        </Button>
      </form>
      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-xs text-muted">
            <tr>
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Group</th>
              <th className="px-4 py-2 font-medium">Used by</th>
              <th className="px-4 py-2 font-medium">
                <span className="sr-only">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {categories.map((category) => {
              const uses = category.projectCount + category.postCount;
              return (
                <tr key={category.id}>
                  <td className="px-4 py-2">
                    <input
                      aria-label={`Name of ${category.name}`}
                      defaultValue={category.name}
                      onBlur={(event) => {
                        const next = event.target.value.trim();
                        if (next && next !== category.name)
                          run(() => updateCategory(category.id, { name: next }));
                      }}
                      className="w-full rounded border border-transparent bg-transparent px-1 py-0.5 hover:border-border focus:border-accent focus:outline-none"
                    />
                    <span className="block px-1 font-mono text-xs text-muted">{category.slug}</span>
                  </td>
                  <td className="px-4 py-2">
                    <select
                      aria-label={`Group of ${category.name}`}
                      value={category.group}
                      onChange={(event) =>
                        run(() =>
                          updateCategory(category.id, {
                            group: event.target.value as CategoryGroup,
                          }),
                        )
                      }
                      className="rounded border border-border bg-background px-2 py-1 text-sm"
                    >
                      {GROUPS.map(([value, label]) => (
                        <option key={value} value={value}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-4 py-2 whitespace-nowrap text-muted">
                    {category.projectCount} projects, {category.postCount} posts
                  </td>
                  <td className="px-4 py-2">
                    <div className="flex justify-end gap-2">
                      <select
                        aria-label={`Merge ${category.name} into`}
                        value=""
                        onChange={(event) => {
                          const into = categories.find(
                            (other) => other.id === Number(event.target.value),
                          );
                          if (
                            into &&
                            window.confirm(
                              `Merge "${category.name}" into "${into.name}"? Its projects and posts move to "${into.name}", and "${category.name}" is deleted.`,
                            )
                          ) {
                            run(() => mergeCategory(category.id, into.id));
                          }
                        }}
                        className="rounded border border-border bg-background px-2 py-1 text-xs"
                      >
                        <option value="">Merge into…</option>
                        {categories
                          .filter((other) => other.id !== category.id)
                          .map((other) => (
                            <option key={other.id} value={other.id}>
                              {other.name}
                            </option>
                          ))}
                      </select>
                      <Button
                        variant="danger"
                        disabled={pending || uses > 0}
                        title={
                          uses > 0 ? 'In use: merge it into another technology instead' : undefined
                        }
                        onClick={() =>
                          window.confirm(`Delete "${category.name}"?`) &&
                          run(() => deleteCategory(category.id))
                        }
                      >
                        Delete
                      </Button>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
