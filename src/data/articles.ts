import { runtimeChapters } from '../content/backend-foundations/runtime'
import {
  foundations,
  lessonSections,
  lessonSlug,
} from '../content/backend-foundations'
import { z } from 'zod'
import { getArticleHeadings } from './article-headings'
import type { ArticleHeading } from './article-headings'

const articleSchema = z.object({
  slug: z.string().regex(/^[a-z0-9-]+$/),
  title: z.string().min(1),
  description: z.string().min(1),
  category: z.enum(['Frontend', 'Backend & Data']),
  tags: z.array(z.string()),
  date: z.string().date(),
  kind: z
    .enum(['example', 'outline', 'placeholder', 'article'])
    .default('example'),
  chapter: z
    .object({
      parent: z.string().regex(/^[a-z0-9-]+$/),
      order: z.number().int().positive(),
      section: z.string().min(1),
    })
    .optional(),
})

/** A validated, file-backed article ready for reading. */
export type Article = z.infer<typeof articleSchema> & {
  readonly headings: readonly ArticleHeading[]
  readonly body: string
  readonly minutes: number
}

const files = import.meta.glob<string>('../content/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** Validate Markdown metadata and collect heading anchors before indexing. */
const markdownArticles = Object.entries(files).map(([file, source]) => {
  const separator = source.indexOf('\n---\n')
  if (separator < 0) throw new Error(`Missing metadata separator in ${file}`)
  const metadata = articleSchema.parse(JSON.parse(source.slice(0, separator)))
  const body = source.slice(separator + 5)
  return {
    ...metadata,
    body,
    headings: getArticleHeadings(body),
    minutes: Math.max(1, Math.ceil(body.split(/\s+/).length / 200)),
  }
})

const course = {
  slug: 'backend-foundations',
  title: 'Backend foundations',
  description:
    'Learn how a workshop registration service works, one problem at a time. Start with the event loop or choose the topic you need.',
  category: 'Backend & Data',
  tags: [
    'Node.js',
    'TypeScript',
    'System design',
    'Databases',
    'Data pipelines',
    'Interview preparation',
    'Event loop',
    'Promises',
    'async/await',
    'Streams',
    'Worker threads',
    'Configuration',
    'dotenv',
  ],
  date: '2026-12-29',
  kind: 'outline',
}

const runtimeArticles = runtimeChapters.map(
  ({ slug, section, title, description, sections }, index) => ({
    ...articleSchema.parse({
      ...course,
      slug,
      title,
      description,
      kind: 'article',
      chapter: { parent: course.slug, order: index + 1, section },
    }),
    body: '',
    minutes: 0,
    headings: sections.map(([id, title]) => ({ id, title, depth: 2 })),
  }),
)

const lessons = foundations.map(
  ({ practice, section, title, description }, index) => {
    const interview = markdownArticles.find(
      (article) =>
        article.slug === practice &&
        article.chapter?.parent === 'backend-in-practice',
    )
    if (!interview) throw new Error('Missing interview for ' + practice)
    return {
      ...articleSchema.parse({
        ...course,
        slug: lessonSlug(practice),
        title,
        description,
        kind: 'article',
        tags: interview.tags,
        chapter: {
          parent: course.slug,
          order: runtimeArticles.length + index + 1,
          section,
        },
      }),
      body: '',
      minutes: 0,
      headings: lessonSections,
    }
  },
)

/** Keep lesson text in the article route bundle and expose metadata to discovery. */
export const articles: readonly Article[] = [
  { ...articleSchema.parse(course), body: '', minutes: 0, headings: [] },
  ...runtimeArticles,
  ...lessons,
  ...markdownArticles,
].sort((a, b) => b.date.localeCompare(a.date))

const articleSlugs = new Set<string>()
for (const article of articles) {
  if (articleSlugs.has(article.slug))
    throw new Error(`Duplicate article slug: ${article.slug}`)
  articleSlugs.add(article.slug)
  if (article.chapter) {
    const parent = articles.find(
      (candidate) => candidate.slug === article.chapter?.parent,
    )
    if (!parent || parent.slug === article.slug) {
      throw new Error(`Invalid chapter parent: ${article.slug}`)
    }
    const ancestors = new Set([article.slug])
    let ancestor: Article | undefined = parent
    while (ancestor) {
      if (ancestors.has(ancestor.slug)) {
        throw new Error(`Chapter parent cycle: ${article.slug}`)
      }
      ancestors.add(ancestor.slug)
      if (!ancestor.chapter && ancestor.kind !== 'outline') {
        throw new Error(`Invalid chapter root: ${article.slug}`)
      }
      const parentSlug: string | undefined = ancestor.chapter?.parent
      ancestor = parentSlug
        ? articles.find((candidate) => candidate.slug === parentSlug)
        : undefined
    }
    if (
      articles.some(
        (candidate) =>
          candidate.slug !== article.slug &&
          candidate.chapter?.parent === article.chapter?.parent &&
          candidate.chapter?.order === article.chapter?.order,
      )
    ) {
      throw new Error(`Duplicate chapter order: ${article.slug}`)
    }
  }
}

/** Top-level entries for the article index; chapters are reached through their parent. */
export const indexArticles = articles.filter((article) => !article.chapter)
