'use client';

import { AI_SUMMARY_MAX_LENGTH, slugify } from '@portfolio/shared';
import { Field, inputClass } from './ui';

/** Title and slug. The slug follows the title until it's edited by hand. */
export function TitleSlugFields({
  title,
  slug,
  live,
  onChange,
}: {
  title: string;
  slug: string;
  live: boolean;
  onChange: (next: { title: string; slug: string }) => void;
}) {
  const followsTitle = slug === '' || slug === slugify(title);
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label="Title">
        <input
          required
          maxLength={200}
          value={title}
          onChange={(event) =>
            onChange({
              title: event.target.value,
              slug: followsTitle && !live ? slugify(event.target.value) : slug,
            })
          }
          className={inputClass}
        />
      </Field>
      <Field
        label="URL slug"
        hint={
          live
            ? 'Changing it keeps the old link working (it redirects).'
            : 'Lowercase words and dashes.'
        }
      >
        <input
          required
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          value={slug}
          onChange={(event) => onChange({ title, slug: event.target.value })}
          className={`${inputClass} font-mono`}
        />
      </Field>
    </div>
  );
}

/** The pasted AI summary (spec 001, 9.3), with a character counter. */
export function AiSummaryField({
  value,
  onChange,
}: {
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <Field
      label="AI summary (optional)"
      hint={`${value.length} / ${AI_SUMMARY_MAX_LENGTH} characters. Paste a summary; readers reveal it with "Summarize with AI".`}
      error={
        value.length > AI_SUMMARY_MAX_LENGTH
          ? `Too long by ${value.length - AI_SUMMARY_MAX_LENGTH} characters`
          : null
      }
    >
      <textarea
        rows={4}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={inputClass}
      />
    </Field>
  );
}

export function Checkbox({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex items-start gap-2 text-sm">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="mt-0.5 accent-[var(--accent)]"
      />
      <span>
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-xs text-muted">{hint}</span>}
      </span>
    </label>
  );
}
