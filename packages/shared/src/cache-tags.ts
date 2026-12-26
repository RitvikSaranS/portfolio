/**
 * Website cache tags. The website tags its cached reads with these; the admin's
 * Server Actions and the API's launch processor refresh them after changes.
 */
export const cacheTags = {
  projects: 'projects',
  project: (slug: string) => `project:${slug}`,
  posts: 'posts',
  post: (slug: string) => `post:${slug}`,
  categories: 'categories',
  redirects: 'redirects',
  resume: 'resume',
  milestones: 'milestones',
} as const;
