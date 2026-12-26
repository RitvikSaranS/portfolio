import Link from 'next/link';
import type { CategoryWithCounts } from '@portfolio/shared';
import type { SkillGroup } from '@/content/site';

/** Compares names ignoring case and punctuation: "Node.js" matches "nodejs", "C#" matches "csharp". */
function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/#/g, 'sharp')
    .replace(/[^a-z0-9]/g, '');
}

function plural(count: number, word: string): string {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}

/**
 * Skills grouped by area. A skill used by live projects or posts links to its
 * technology page and shows how many, so every claim has evidence one click away.
 */
export function SkillGroups({
  groups,
  categories,
}: {
  groups: readonly SkillGroup[];
  categories: CategoryWithCounts[];
}) {
  const byName = new Map<string, CategoryWithCounts>();
  for (const category of categories) {
    byName.set(normalize(category.slug), category);
    byName.set(normalize(category.name), category);
  }

  return (
    <div>
      <dl className="space-y-4">
        {groups.map((group) => (
          <div key={group.label} className="grid gap-2 sm:grid-cols-[10rem_1fr]">
            <dt className="text-sm font-medium sm:pt-0.5">{group.label}</dt>
            <dd>
              <ul className="flex flex-wrap gap-2">
                {group.skills.map((skill) => {
                  const category = byName.get(normalize(skill));
                  const uses = category ? category.projectCount + category.postCount : 0;
                  if (!category || uses === 0) {
                    return (
                      <li key={skill}>
                        <span className="inline-block rounded-full border border-border px-2.5 py-0.5 text-xs text-muted">
                          {skill}
                        </span>
                      </li>
                    );
                  }
                  const evidence = [
                    category.projectCount > 0 && plural(category.projectCount, 'project'),
                    category.postCount > 0 && plural(category.postCount, 'post'),
                  ]
                    .filter(Boolean)
                    .join(', ');
                  return (
                    <li key={skill}>
                      <Link
                        href={`/tech/${category.slug}`}
                        title={`${skill}: ${evidence}`}
                        className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/5 px-2.5 py-0.5 text-xs font-medium text-foreground transition-colors hover:border-accent hover:text-accent"
                      >
                        {skill}
                        <span
                          className="font-mono text-[0.65rem] text-accent"
                          aria-label={evidence}
                        >
                          {uses}
                        </span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-xs text-muted">
        Highlighted skills link to the projects and posts that use them; the number is how many.
      </p>
    </div>
  );
}
