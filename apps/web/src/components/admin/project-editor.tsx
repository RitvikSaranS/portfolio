'use client';

import Link from 'next/link';
import {
  PROJECT_HIGHLIGHTS_MAX,
  type AdminCategory,
  type AdminProject,
  type MediaItem,
  type ProjectType,
} from '@portfolio/shared';
import { CategoryPicker } from './category-picker';
import { AiSummaryField, Checkbox, TitleSlugFields } from './common-fields';
import { ContentEditor } from './content-editor';
import { CoverPicker } from './cover-picker';
import { MarkdownEditor } from './markdown-editor';
import { Field, StateBadge, inputClass } from './ui';

/** The structure every case study follows (spec 002, P4). */
const CASE_STUDY_TEMPLATE = `## Context

Who it was for, and where it sat in the business.

## The problem

What was slow, broken or missing, and why it mattered. Use numbers if you have them.

## Constraints

Deadlines, team size, legacy systems, compliance: what shaped the solution.

## Approach

The decisions that mattered, and the options you turned down.

## Architecture

\`\`\`mermaid
flowchart LR
  Client --> API[NestJS API]
  API --> DB[(PostgreSQL)]
  API --> Queue[[Kafka]]
\`\`\`

## Results

- Metric before → after
- Who uses it now

## Trade-offs

What you gave up, and why it was worth it.

## What I'd do differently

The lesson you'd take into the next project.
`;

interface ProjectValues {
  title: string;
  slug: string;
  summary: string;
  type: ProjectType;
  company: string;
  role: string;
  highlights: string;
  content: string;
  aiSummary: string;
  repoUrl: string;
  liveUrl: string;
  startedAt: string;
  endedAt: string;
  featured: boolean;
  sortOrder: number;
  notifySubscribers: boolean;
  categoryIds: number[];
  coverImageId: number | null;
}

const month = (iso: string | null) => (iso ? iso.slice(0, 7) : '');

function toValues(project: AdminProject | null): ProjectValues {
  return {
    title: project?.title ?? '',
    slug: project?.slug ?? '',
    summary: project?.summary ?? '',
    type: project?.type ?? 'PERSONAL',
    company: project?.company ?? '',
    role: project?.role ?? '',
    highlights: project?.highlights.join('\n') ?? '',
    content: project?.content ?? '',
    aiSummary: project?.aiSummary ?? '',
    repoUrl: project?.repoUrl ?? '',
    liveUrl: project?.liveUrl ?? '',
    startedAt: month(project?.startedAt ?? null),
    endedAt: month(project?.endedAt ?? null),
    featured: project?.featured ?? false,
    sortOrder: project?.sortOrder ?? 0,
    notifySubscribers: project?.notifySubscribers ?? true,
    categoryIds: project?.categoryIds ?? [],
    coverImageId: project?.coverImageId ?? null,
  };
}

function toInput(values: ProjectValues): Record<string, unknown> {
  return {
    ...values,
    highlights: values.highlights
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean),
    startedAt: values.startedAt ? `${values.startedAt}-01` : null,
    endedAt: values.endedAt ? `${values.endedAt}-01` : null,
  };
}

export function ProjectEditor({
  project,
  categories,
  images,
}: {
  project: AdminProject | null;
  categories: AdminCategory[];
  images: MediaItem[];
}) {
  const seriesCount = project?.seriesPosts.length ?? 0;
  return (
    <ContentEditor
      entity="projects"
      record={project}
      initialValues={toValues(project)}
      toInput={toInput}
      deleteWarning={
        seriesCount
          ? `Its ${seriesCount} series post${seriesCount > 1 ? 's' : ''} will be deleted too.`
          : undefined
      }
      fields={(values, set) => (
        <>
          <TitleSlugFields
            title={values.title}
            slug={values.slug}
            live={project?.state === 'live'}
            onChange={(next) => {
              set('title', next.title);
              set('slug', next.slug);
            }}
          />
          <Field label="Summary" hint="One or two sentences for cards and link previews.">
            <textarea
              required
              rows={2}
              maxLength={400}
              value={values.summary}
              onChange={(event) => set('summary', event.target.value)}
              className={inputClass}
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Type">
              <select
                value={values.type}
                onChange={(event) => set('type', event.target.value as ProjectType)}
                className={inputClass}
              >
                <option value="PERSONAL">Personal</option>
                <option value="PROFESSIONAL">Professional</option>
              </select>
            </Field>
            <Field label={values.type === 'PROFESSIONAL' ? 'Company (required)' : 'Company'}>
              <input
                required={values.type === 'PROFESSIONAL'}
                value={values.company}
                onChange={(event) => set('company', event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Your role">
              <input
                value={values.role}
                onChange={(event) => set('role', event.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
          <Field
            label="Key results"
            hint={`One per line, up to ${PROJECT_HIGHLIGHTS_MAX}. Shown first on the page.`}
          >
            <textarea
              rows={4}
              value={values.highlights}
              onChange={(event) => set('highlights', event.target.value)}
              className={inputClass}
            />
          </Field>
          <MarkdownEditor
            label="Case study"
            value={values.content}
            onChange={(value) => set('content', value)}
            template={{ label: 'Case study outline', text: CASE_STUDY_TEMPLATE }}
          />
          <AiSummaryField value={values.aiSummary} onChange={(value) => set('aiSummary', value)} />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Repository URL">
              <input
                type="url"
                value={values.repoUrl}
                onChange={(event) => set('repoUrl', event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Live URL">
              <input
                type="url"
                value={values.liveUrl}
                onChange={(event) => set('liveUrl', event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Started">
              <input
                type="month"
                value={values.startedAt}
                onChange={(event) => set('startedAt', event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Ended" hint="Leave empty if ongoing.">
              <input
                type="month"
                value={values.endedAt}
                onChange={(event) => set('endedAt', event.target.value)}
                className={inputClass}
              />
            </Field>
          </div>
        </>
      )}
      sidebar={(values, set) => (
        <>
          <CoverPicker
            images={images}
            value={values.coverImageId}
            current={project?.coverImage ?? null}
            onChange={(id) => set('coverImageId', id)}
          />
          <CategoryPicker
            categories={categories}
            selected={values.categoryIds}
            onChange={(ids) => set('categoryIds', ids)}
          />
          <div className="flex flex-col gap-3">
            <Checkbox
              label="Featured"
              hint="Shown on the home page."
              checked={values.featured}
              onChange={(checked) => set('featured', checked)}
            />
            <Field label="Sort order" hint="Lower comes first.">
              <input
                type="number"
                value={values.sortOrder}
                onChange={(event) => set('sortOrder', Number(event.target.value))}
                className={inputClass}
              />
            </Field>
            <Checkbox
              label="Email subscribers when it goes live"
              checked={values.notifySubscribers}
              onChange={(checked) => set('notifySubscribers', checked)}
            />
          </div>
          {project && (
            <section className="text-sm">
              <h2 className="mb-2 font-medium">Series posts</h2>
              {project.seriesPosts.length === 0 ? (
                <p className="text-xs text-muted">
                  None. Link a post to this project from the post editor.
                </p>
              ) : (
                <ul className="flex flex-col gap-1.5">
                  {project.seriesPosts.map((post) => (
                    <li key={post.id} className="flex items-center justify-between gap-2">
                      <Link href={`/admin/posts/${post.id}`} className="hover:text-accent">
                        {post.seriesOrder ? `${post.seriesOrder}. ` : ''}
                        {post.title}
                      </Link>
                      <StateBadge state={post.state} />
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}
        </>
      )}
    />
  );
}
