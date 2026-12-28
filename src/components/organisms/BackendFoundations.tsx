import type { ReactElement } from 'react'
import {
  ArrowRight,
  BookOpen,
  ChevronRight,
  MessagesSquare,
} from 'lucide-react'
import { Link } from 'react-router'
import type { Article } from '../../data/articles'
import {
  lessonSections,
  lessonSlug,
  type PracticeSlug,
} from '../../content/backend-foundations'
import { lessons } from '../../content/backend-foundations/lessons'
import { interviewDiagrams } from './interview-diagram-catalog'

const firstLesson = lessonSlug('nodejs-event-loop')

/** Give a new reader a starting point before the interview gallery. */
export function FoundationsLink(): ReactElement {
  return (
    <Link
      to="/article/backend-foundations"
      className="mt-6 flex items-center gap-4 rounded-xl border border-(--line) bg-(--soft) p-5 text-(--violet) hover:border-current"
    >
      <BookOpen className="shrink-0" />
      <span>
        <strong className="block">Learn the concepts first</strong>
        <span className="mt-1 block text-sm leading-6 text-(--text)">
          Explore the Node.js runtime or open the lesson that matches your
          interview.
        </span>
      </span>
      <ArrowRight className="ml-auto shrink-0" />
    </Link>
  )
}

/** Keep the course in prerequisite order, independent of the mock interview order. */
export function FoundationsOutline({
  chapters,
}: {
  readonly chapters: readonly Article[]
}): ReactElement {
  const sections = new Set(chapters.map((chapter) => chapter.chapter?.section))
  return (
    <nav aria-label="Lessons">
      <div className="my-7 flex flex-wrap items-center gap-5">
        <Link
          className="inline-flex items-center gap-3 rounded-lg bg-(--violet) px-4 py-3 font-semibold text-(--bg)"
          to={'/article/' + firstLesson}
        >
          Start with the event loop <ArrowRight size={18} />
        </Link>
        <Link
          className="text-sm text-(--violet) hover:underline"
          to="/article/backend-in-practice"
        >
          Go to interview prep
        </Link>
      </div>
      {[...sections].map((section) => (
        <section key={section} className="my-9">
          <h2 className="mb-2 text-xl font-semibold">{section}</h2>
          <ol className="divide-y divide-(--line) border-y border-(--line)">
            {chapters
              .filter((chapter) => chapter.chapter?.section === section)
              .map((chapter) => (
                <li key={chapter.slug}>
                  <Link
                    className="group flex items-baseline gap-3 py-4 sm:gap-5"
                    to={'/article/' + chapter.slug}
                  >
                    <span className="font-mono text-sm text-(--violet)">
                      {String(chapter.chapter?.order).padStart(2, '0')}
                    </span>
                    <span>
                      <strong className="block group-hover:text-(--violet)">
                        {chapter.title}
                      </strong>
                      <span className="mt-1 block text-sm leading-6 text-(--muted)">
                        {chapter.description}
                      </span>
                    </span>
                    <ChevronRight
                      size={18}
                      className="ml-auto shrink-0 self-center text-(--muted)"
                    />
                  </Link>
                </li>
              ))}
          </ol>
        </section>
      ))}
    </nav>
  )
}

/** Cross-link a lesson and its interview without combining their navigation trees. */
export function StudyNavigation({
  practice,
  learning,
}: {
  readonly practice: PracticeSlug
  readonly learning: boolean
}): ReactElement {
  const linkStyle =
    'flex min-h-12 items-center justify-center gap-2 rounded-md text-sm font-semibold hover:text-(--violet) aria-[current=page]:bg-(--soft) aria-[current=page]:text-(--violet)'
  return (
    <nav
      aria-label="Study mode"
      className="my-6 grid grid-cols-2 rounded-lg border border-(--line) p-1"
    >
      <Link
        className={linkStyle}
        to={'/article/' + lessonSlug(practice)}
        aria-current={learning ? 'page' : undefined}
      >
        <BookOpen size={17} />
        Learn first
      </Link>
      <Link
        className={linkStyle}
        to={'/article/' + practice}
        aria-current={learning ? undefined : 'page'}
      >
        <MessagesSquare size={17} />
        Interview
      </Link>
    </nav>
  )
}

/** Explain, experiment and recall before handing off to the timed prompt. */
export function BackendLesson({
  practice,
}: {
  readonly practice: Exclude<PracticeSlug, 'nodejs-event-loop'>
}): ReactElement {
  const lesson = lessons[practice]
  const diagram = interviewDiagrams.find((item) => item.slug === practice)
  if (!diagram) throw new Error('Missing lesson diagram for ' + practice)
  const [concept, experiment, recall] = lessonSections
  return (
    <>
      <div className="prose">
        <p>{lesson.intro}</p>
        <Link
          to={'/article/' + lessonSlug(practice) + '?section=' + experiment.id}
        >
          Jump to the interactive diagram
        </Link>
        <h2 id={concept.id}>{concept.title}</h2>
        <p>{lesson.concept}</p>
        <pre>
          <code>{lesson.example}</code>
        </pre>
        <p>{lesson.explain}</p>
        <h2 id={experiment.id}>{experiment.title}</h2>
        <ol>
          {lesson.experiment.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
        <diagram.View />
        <blockquote>{lesson.takeaway}</blockquote>
        <h2 id={recall.id}>{recall.title}</h2>
        <p>{lesson.question}</p>
        <details className="practice-answer">
          <summary>Show explanation</summary>
          <p>{lesson.answer}</p>
        </details>
        <a className="text-sm" href={lesson.source[1]}>
          {lesson.source[0]}
        </a>
      </div>
      <Link
        className="mt-7 flex items-center justify-between gap-3 rounded-lg bg-(--soft) p-4 font-semibold text-(--violet) hover:underline"
        to={'/article/' + practice}
      >
        Try the interview question <ArrowRight size={18} />
      </Link>
    </>
  )
}
