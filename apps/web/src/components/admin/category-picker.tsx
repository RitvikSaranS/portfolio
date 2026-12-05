'use client';

import { CATEGORY_GROUP_LABELS, type AdminCategory, type CategoryGroup } from '@portfolio/shared';

/** Technologies as toggle chips, grouped like the public site shows them. */
export function CategoryPicker({
  categories,
  selected,
  onChange,
}: {
  categories: AdminCategory[];
  selected: number[];
  onChange: (ids: number[]) => void;
}) {
  const groups = (Object.keys(CATEGORY_GROUP_LABELS) as CategoryGroup[])
    .map((group) => ({ group, items: categories.filter((category) => category.group === group) }))
    .filter(({ items }) => items.length > 0);

  function toggle(id: number) {
    onChange(selected.includes(id) ? selected.filter((value) => value !== id) : [...selected, id]);
  }

  return (
    <fieldset className="flex flex-col gap-3 text-sm">
      <legend className="mb-1.5 font-medium">Technologies</legend>
      {categories.length === 0 && (
        <p className="text-xs text-muted">None yet: add them under Technologies.</p>
      )}
      {groups.map(({ group, items }) => (
        <div key={group}>
          <p className="mb-1 text-xs text-muted">{CATEGORY_GROUP_LABELS[group]}</p>
          <div className="flex flex-wrap gap-1.5">
            {items.map((category) => {
              const on = selected.includes(category.id);
              return (
                <button
                  key={category.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => toggle(category.id)}
                  className={`rounded-full border px-2.5 py-0.5 text-xs ${on ? 'border-accent bg-accent/10 text-accent' : 'border-border text-muted hover:text-foreground'}`}
                >
                  {category.name}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </fieldset>
  );
}
