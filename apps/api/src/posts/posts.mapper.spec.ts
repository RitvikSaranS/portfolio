import type { Post } from '../generated/prisma/client.js';
import { toPostSeries } from './posts.mapper.js';

const post = (id: number) => ({ id, slug: `part-${id}`, title: `Part ${id}` }) as Post;
const series = {
  project: { slug: 'project', title: 'Project' },
  posts: [post(7), post(3), post(9)],
};

describe('toPostSeries', () => {
  it('numbers parts by position in the live series', () => {
    expect(toPostSeries(3, series)).toEqual({
      project: series.project,
      part: 2,
      total: 3,
      previous: { slug: 'part-7', title: 'Part 7' },
      next: { slug: 'part-9', title: 'Part 9' },
    });
  });

  it('has no previous for the first part and no next for the last', () => {
    expect(toPostSeries(7, series)?.previous).toBeNull();
    expect(toPostSeries(9, series)?.next).toBeNull();
  });

  it('returns null without a live project or when the post is not in the series', () => {
    expect(toPostSeries(3, null)).toBeNull();
    expect(toPostSeries(42, series)).toBeNull();
  });
});
