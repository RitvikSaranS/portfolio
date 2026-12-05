'use client';

import {
  slugify,
  type AdminCategory,
  type AdminPost,
  type AdminProjectSummary,
  type MediaItem,
} from '@portfolio/shared';
import { CopyButton } from '@/components/copy-button';
import { toCrossPostMarkdown } from '@/lib/cross-post';
import { matchTechnologies } from '@/lib/post-import';
import { siteConfig } from '@/lib/site';
import { CategoryPicker } from './category-picker';
import { AiSummaryField, Checkbox, TitleSlugFields } from './common-fields';
import { ContentEditor } from './content-editor';
import { CoverPicker } from './cover-picker';
import { MarkdownEditor } from './markdown-editor';
import { MarkdownImport } from './markdown-import';
import { Field, inputClass } from './ui';

interface PostValues {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  aiSummary: string;
  projectId: number | null;
  seriesOrder: string;
  canonicalUrl: string;
  mediumUrl: string;
  hashnodeUrl: string;
  notifySubscribers: boolean;
  categoryIds: number[];
  coverImageId: number | null;
}

function toValues(post: AdminPost | null): PostValues {
  return {
    title: post?.title ?? '',
    slug: post?.slug ?? '',
    excerpt: post?.excerpt ?? '',
    content: post?.content ?? '',
    aiSummary: post?.aiSummary ?? '',
    projectId: post?.projectId ?? null,
    seriesOrder: post?.seriesOrder ? String(post.seriesOrder) : '',
    canonicalUrl: post?.canonicalUrl ?? '',
    mediumUrl: post?.mediumUrl ?? '',
    hashnodeUrl: post?.hashnodeUrl ?? '',
    notifySubscribers: post?.notifySubscribers ?? true,
    categoryIds: post?.categoryIds ?? [],
    coverImageId: post?.coverImageId ?? null,
  };
}

function toInput(values: PostValues): Record<string, unknown> {
  return {
    ...values,
    seriesOrder: values.projectId && values.seriesOrder ? Number(values.seriesOrder) : null,
  };
}

export function PostEditor({
  post,
  categories,
  projects,
  images,
}: {
  post: AdminPost | null;
  categories: AdminCategory[];
  projects: AdminProjectSummary[];
  images: MediaItem[];
}) {
  return (
    <ContentEditor
      entity="posts"
      record={post}
      initialValues={toValues(post)}
      toInput={toInput}
      toolbar={(values) => (
        <CopyButton
          label="Copy for Medium / Hashnode"
          value={() =>
            toCrossPostMarkdown(
              {
                title: values.title,
                content: values.content,
                url: `${siteConfig.url}/blog/${values.slug}`,
              },
              siteConfig.url,
            )
          }
        />
      )}
      fields={(values, set) => (
        <>
          <MarkdownImport
            hasContent={Boolean(values.title || values.content)}
            onImport={(imported) => {
              const live = post?.state === 'live';
              if (imported.title) set('title', imported.title);
              if (!live && (imported.slug || imported.title)) {
                set('slug', slugify(imported.slug || imported.title!));
              }
              if (imported.excerpt) set('excerpt', imported.excerpt);
              set('content', imported.content);
              if (imported.aiSummary) set('aiSummary', imported.aiSummary);
              if (imported.canonicalUrl) set('canonicalUrl', imported.canonicalUrl);
              const tech = matchTechnologies(imported.technologies, categories);
              if (tech.ids.length) set('categoryIds', tech.ids);
              return tech.unknown.length
                ? `Imported. Not in your technologies yet (add them under Technologies, then select them): ${tech.unknown.join(', ')}.`
                : null;
            }}
          />
          <TitleSlugFields
            title={values.title}
            slug={values.slug}
            live={post?.state === 'live'}
            onChange={(next) => {
              set('title', next.title);
              set('slug', next.slug);
            }}
          />
          <Field
            label="TL;DR"
            hint="Two or three sentences: shown on cards, at the top of the post and in the email."
          >
            <textarea
              required
              rows={3}
              maxLength={500}
              value={values.excerpt}
              onChange={(event) => set('excerpt', event.target.value)}
              className={inputClass}
            />
          </Field>
          <MarkdownEditor
            label="Article"
            value={values.content}
            onChange={(value) => set('content', value)}
            rows={28}
          />
          <AiSummaryField value={values.aiSummary} onChange={(value) => set('aiSummary', value)} />
          <fieldset className="grid gap-4 sm:grid-cols-3">
            <legend className="mb-2 text-sm font-medium">Also published on</legend>
            <Field label="Canonical URL" hint="Only if it was first published elsewhere.">
              <input
                type="url"
                value={values.canonicalUrl}
                onChange={(event) => set('canonicalUrl', event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Medium URL">
              <input
                type="url"
                value={values.mediumUrl}
                onChange={(event) => set('mediumUrl', event.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label="Hashnode URL">
              <input
                type="url"
                value={values.hashnodeUrl}
                onChange={(event) => set('hashnodeUrl', event.target.value)}
                className={inputClass}
              />
            </Field>
          </fieldset>
        </>
      )}
      sidebar={(values, set) => (
        <>
          <CoverPicker
            images={images}
            value={values.coverImageId}
            current={post?.coverImage ?? null}
            onChange={(id) => set('coverImageId', id)}
          />
          <CategoryPicker
            categories={categories}
            selected={values.categoryIds}
            onChange={(ids) => set('categoryIds', ids)}
          />
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-1.5 text-sm font-medium">Series</legend>
            <Field label="Project">
              <select
                value={values.projectId ?? ''}
                onChange={(event) =>
                  set('projectId', event.target.value ? Number(event.target.value) : null)
                }
                className={inputClass}
              >
                <option value="">None</option>
                {projects.map((project) => (
                  <option key={project.id} value={project.id}>
                    {project.title}
                  </option>
                ))}
              </select>
            </Field>
            {values.projectId && (
              <Field label="Part number" hint="Leave empty to order by publish date.">
                <input
                  type="number"
                  min={1}
                  max={999}
                  value={values.seriesOrder}
                  onChange={(event) => set('seriesOrder', event.target.value)}
                  className={inputClass}
                />
              </Field>
            )}
          </fieldset>
          <Checkbox
            label="Email subscribers when it goes live"
            hint="Title, TL;DR and a link. Sent once, the first time it goes live."
            checked={values.notifySubscribers}
            onChange={(checked) => set('notifySubscribers', checked)}
          />
        </>
      )}
    />
  );
}
