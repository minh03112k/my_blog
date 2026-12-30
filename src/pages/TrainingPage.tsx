import type { ReactElement } from 'react'
import { Link, NavLink, useParams } from 'react-router'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Braces,
  ChevronRight,
  Clock3,
  Database,
  FileCode2,
  ListChecks,
  Route,
  Workflow,
} from 'lucide-react'
import { trainingWeek, type TrainingDay } from '../data/training-week'
import { PredictionLab } from '../components/organisms/PredictionLab'
import './TrainingPage.css'

function dayPath(index: number) {
  return `/training/day-${index + 1}`
}

function WeekOverview() {
  return (
    <section className="training">
      <div className="training-label">
        <BookOpen size={18} /> My Learning Training
      </div>
      <div className="week-intro">
        <div>
          <h1>JavaScript &amp; Node.js</h1>
          <p>
            Follow a customer record through a REST API and a data migration.
            Each day, predict what a script prints, then build both sides
            yourself.
          </p>
          <Link className="start-day" to={dayPath(0)}>
            Start day 1 <ArrowRight size={18} />
          </Link>
        </div>
        <div className="record-flow" aria-hidden="true">
          <div className="flow-source">
            <span>
              <FileCode2 size={16} /> customer.js
            </span>
            <code>
              <b>const</b> id = <em>' 007 '</em>
              <br />
              id.<b>trim</b>()
            </code>
          </div>
          <svg viewBox="0 0 80 144" preserveAspectRatio="none">
            <path d="M0 72H22Q40 72 40 54V36Q40 18 58 18H80M22 72Q40 72 40 90V108Q40 126 58 126H80" />
            <circle cx="34" cy="72" r="5" />
          </svg>
          <div className="flow-targets">
            <span>
              <Braces /> API <code>"007"</code>
            </span>
            <span>
              <Database /> Import <code>"007"</code>
            </span>
          </div>
        </div>
      </div>
      <div className="week-heading">
        <h2>Week 1</h2>
        <span>
          <Clock3 size={16} /> 2 hours a day
        </span>
      </div>
      <ol className="week-plan">
        {trainingWeek.map((day, index) => (
          <li key={day.title}>
            <Link to={dayPath(index)}>
              <span>Day {index + 1}</span>
              <div>
                <h3>{day.title}</h3>
                <p>{day.goal}</p>
              </div>
              <ChevronRight size={20} />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}

function Practice({ day }: { readonly day: TrainingDay }) {
  return (
    <section className="practice">
      <h2>
        <Workflow size={22} /> Practice in Node.js
      </h2>
      <p>
        Spend 30 minutes on the example, 40 minutes on each exercise and 10
        minutes comparing your results.
      </p>
      {(
        [
          ['TypeScript REST API', Route, day.api],
          ['Data migration operations', Database, day.migration],
        ] as const
      ).map(([role, Icon, exercise]) => (
        <section key={role}>
          <div className="training-label">
            <Icon size={17} /> {role}
          </div>
          <h3>{exercise.title}</h3>
          <p>{exercise.task}</p>
          <details>
            <summary>
              <ListChecks size={18} /> Check your work{' '}
              <ChevronRight size={16} />
            </summary>
            <p>{exercise.check}</p>
          </details>
        </section>
      ))}
    </section>
  )
}

function focusLesson(heading: HTMLHeadingElement | null) {
  heading?.focus({ preventScroll: true })
}

function DayLesson({
  day,
  index,
}: {
  readonly day: TrainingDay
  readonly index: number
}) {
  return (
    <div className="training">
      <Link className="training-label" to="/training">
        <ArrowLeft size={17} /> My Learning Training
      </Link>
      <div className="lesson-layout">
        <nav aria-label="Week 1 lessons">
          <strong>Week 1</strong>
          <ol>
            {trainingWeek.map((item, number) => (
              <li key={item.title}>
                <NavLink to={dayPath(number)}>
                  <span>{number + 1}</span>
                  {item.title}
                </NavLink>
              </li>
            ))}
          </ol>
        </nav>
        <section className="day-lesson">
          <div className="lesson-meta">
            Day {index + 1} of {trainingWeek.length}{' '}
            <span>
              <Clock3 size={16} /> 2 hours
            </span>
          </div>
          <h1 tabIndex={-1} ref={focusLesson}>
            {day.title}
          </h1>
          <p>{day.concept}</p>
          <PredictionLab day={day} dayNumber={index + 1} />
          <Practice day={day} />
          <nav className="lesson-pager" aria-label="Continue training">
            <Link to={index ? dayPath(index - 1) : '/training'}>
              <ArrowLeft size={16} /> {index ? `Day ${index}` : 'Week 1'}
            </Link>
            <Link
              className="start-day"
              to={trainingWeek[index + 1] ? dayPath(index + 1) : '/training'}
            >
              {trainingWeek[index + 1] ? `Day ${index + 2}` : 'Week overview'}{' '}
              <ArrowRight size={16} />
            </Link>
          </nav>
        </section>
      </div>
    </div>
  )
}

/** Training has its own index and recovery link outside the article collection. */
export function TrainingPage(): ReactElement {
  const { day } = useParams<'day'>()
  if (day === undefined) return <WeekOverview />
  const index = trainingWeek.findIndex(
    (_, i) => dayPath(i) === `/training/${day}`,
  )
  const lesson = trainingWeek[index]
  if (!lesson)
    return (
      <section className="empty">
        <h1>Lesson not found</h1>
        <Link to="/training">View the week plan</Link>
      </section>
    )
  return <DayLesson key={day} day={lesson} index={index} />
}
