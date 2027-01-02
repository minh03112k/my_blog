import { useEffect, useRef, useState, type ReactElement } from 'react'
import { Link, useSearchParams } from 'react-router'
import {
  ArrowRight,
  BookOpen,
  Check,
  Copy,
  GitFork,
  ListChecks,
  Terminal,
  type LucideIcon,
} from 'lucide-react'
import { RuntimeQuestion } from '../components/molecules/RuntimeQuestion'
import { RuntimeTabs } from '../components/molecules/RuntimeTabs'
import { runtimeScenarios } from '../components/organisms/runtimeScenarios'
import { runtimeChapters } from '../content/backend-foundations/runtime'
import { examples } from '../content/backend-foundations/runtime-examples'
import {
  pathStages,
  type StageId,
} from '../content/backend-foundations/runtime-path'
import { syncRuntimePath, useRuntimePath } from '../stores/runtime-path-store'
import './NodeRuntime.css'
import './RuntimePath.css'

type Stage = (typeof pathStages)[number]

function stagePath(id: StageId): string {
  return '/nodejs-runtime/path?stage=' + id
}

function Step({
  icon: Icon,
  title,
  children,
}: {
  readonly icon: LucideIcon
  readonly title: string
  readonly children: React.ReactNode
}) {
  return (
    <li>
      <h3>
        <Icon size={18} /> {title}
      </h3>
      {children}
    </li>
  )
}

function ScriptStep({ script }: { readonly script: Stage['script'] }) {
  const [picked, setPicked] = useState<number>()
  const [copied, setCopied] = useState<'yes' | 'failed'>()
  const source = examples[script.file]
  async function copy() {
    try {
      await navigator.clipboard.writeText(source)
      setCopied('yes')
    } catch {
      setCopied('failed')
    }
  }
  return (
    <>
      <p>
        Save this as <code>{script.file}</code>. Make your prediction, then run
        it with Node.js 22.
      </p>
      <div className="path-script">
        <div>
          <span>{script.file}</span>
          <button type="button" onClick={copy}>
            <Copy size={14} />
            <output>
              {copied === 'yes'
                ? 'Copied'
                : copied === 'failed'
                  ? 'Copy blocked. Select the code instead.'
                  : 'Copy'}
            </output>
          </button>
        </div>
        <pre>
          <code>{source}</code>
        </pre>
      </div>
      <RuntimeQuestion
        question={script.question}
        picked={picked}
        onPick={setPicked}
      />
      <pre className="path-commands">
        <code>{script.commands.join('\n')}</code>
      </pre>
      <details>
        <summary>Compare your output</summary>
        <pre>
          <code>{script.expected}</code>
        </pre>
      </details>
    </>
  )
}

function StageCheck({
  stage,
  next,
}: {
  readonly stage: Stage
  readonly next: Stage | undefined
}) {
  const passed = useRuntimePath((state) => state.passed)
  const pass = useRuntimePath((state) => state.pass)
  const firstQuestion = useRef<HTMLDivElement>(null)
  const [picks, setPicks] = useState<Readonly<Record<number, number>>>({})
  const answered = Object.keys(picks).length
  const right = stage.check.filter(
    (question, i) => picks[i] === question.answer,
  ).length
  const total = stage.check.length
  function pick(question: number, choice: number) {
    const all = { ...picks, [question]: choice }
    setPicks(all)
    if (stage.check.every(({ answer }, i) => all[i] === answer)) pass(stage.id)
  }
  return (
    <>
      <p>Get all {total} right in one try to pass the stage.</p>
      <div className="path-questions" ref={firstQuestion} tabIndex={-1}>
        {stage.check.map((question, i) => (
          <RuntimeQuestion
            key={question.prompt}
            question={question}
            picked={picks[i]}
            onPick={(choice) => pick(i, choice)}
          />
        ))}
      </div>
      <output className="path-result">
        {answered === total && right < total && (
          <span>
            {right} of {total} right. Read why, then try again.
          </span>
        )}
        {passed.includes(stage.id) && (
          <span>
            <Check size={18} /> You passed {stage.title}.
          </span>
        )}
      </output>
      {answered === total && right < total && (
        <button
          type="button"
          className="path-action"
          onClick={() => {
            setPicks({})
            firstQuestion.current?.focus()
          }}
        >
          Try again
        </button>
      )}
      <details>
        <summary>Explain it in your own words</summary>
        <p>{stage.explain.prompt}</p>
        <p>Say your answer out loud, then compare.</p>
        <details>
          <summary>Show a good answer</summary>
          <p>{stage.explain.answer}</p>
        </details>
      </details>
      {passed.includes(stage.id) && next && (
        <Link className="path-action" to={stagePath(next.id)}>
          Next stage · {next.title} <ArrowRight size={16} />
        </Link>
      )}
    </>
  )
}

function StageView({ stage }: { readonly stage: Stage }) {
  const check = useRef<HTMLDivElement>(null)
  const lesson = runtimeChapters.find(({ slug }) => slug === stage.lesson)
  const cases = runtimeScenarios.filter((item) => item.stage === stage.id)
  return (
    <div className="path-stage">
      <h2>{stage.title}</h2>
      <p>You are ready to move on when you can {stage.outcome}</p>
      <button
        type="button"
        className="path-skip"
        onClick={() => {
          check.current?.focus({ preventScroll: true })
          check.current?.scrollIntoView({ block: 'start' })
        }}
      >
        Know this already? Go to the check
      </button>
      <ol>
        <Step icon={GitFork} title="Watch and predict">
          <p>
            Step through each case on the map and answer its questions before
            you continue.
          </p>
          <ul className="path-cases">
            {cases.map(({ id, name }) => (
              <li key={id}>
                <Link to={'/nodejs-runtime/map?case=' + id}>
                  {name} <ArrowRight size={15} />
                </Link>
              </li>
            ))}
          </ul>
        </Step>
        <Step icon={BookOpen} title="Read the lesson">
          <p>{lesson?.description}</p>
          <ul className="path-cases">
            <li>
              <Link to={'/article/' + stage.lesson}>
                {lesson?.title} <ArrowRight size={15} />
              </Link>
            </li>
          </ul>
        </Step>
        <Step icon={Terminal} title="Run it yourself">
          <ScriptStep script={stage.script} />
        </Step>
        <Step icon={ListChecks} title="Check your understanding">
          <div ref={check} tabIndex={-1} className="path-check">
            <StageCheck
              stage={stage}
              next={pathStages[pathStages.indexOf(stage) + 1]}
            />
          </div>
        </Step>
      </ol>
    </div>
  )
}

/** A guided route through the map, lessons and scripts. Each stage has its own link. */
export function RuntimePath(): ReactElement {
  const [params] = useSearchParams()
  const passed = useRuntimePath((state) => state.passed)
  const reset = useRuntimePath((state) => state.reset)
  const stages = useRef<HTMLElement>(null)
  const [attempt, setAttempt] = useState(0)
  useEffect(syncRuntimePath, [])
  const upcoming = pathStages.find(({ id }) => !passed.includes(id))
  // Without a stage in the link, stay on the stage that was next when the page opened.
  const [initial] = useState(upcoming ?? pathStages[0])
  const stage =
    pathStages.find(({ id }) => id === params.get('stage')) ?? initial
  return (
    <section className="runtime-guide">
      <div className="runtime-title">
        <div>
          <h1>Node.js runtime</h1>
          <p>
            Learn how Node.js runs your code in five stages. Predict, run and
            explain as you go.
          </p>
        </div>
        <RuntimeTabs current="path" />
      </div>
      <div className="path-layout">
        <nav aria-label="Stages" ref={stages} tabIndex={-1}>
          <ol>
            {pathStages.map(({ id, title }, i) => (
              <li key={id}>
                <Link
                  to={stagePath(id)}
                  aria-current={id === stage.id ? 'page' : undefined}
                  data-passed={passed.includes(id)}
                >
                  <b>
                    {passed.includes(id) ? (
                      <Check size={15} aria-label="Passed" />
                    ) : (
                      i + 1
                    )}
                  </b>
                  {title}
                </Link>
              </li>
            ))}
          </ol>
          <p>
            {passed.length} of {pathStages.length} passed. Saved in this
            browser.
          </p>
          {passed.length > 0 && (
            <button
              type="button"
              onClick={() => {
                reset()
                // Clear the answers too. This button disappears, so keep focus nearby.
                setAttempt(attempt + 1)
                stages.current?.focus()
              }}
            >
              Start over
            </button>
          )}
        </nav>
        <div>
          {!upcoming && (
            <div className="path-done">
              <h2>You passed all five stages</h2>
              <p>Now use them together on two real problems.</p>
              <ul className="path-cases">
                <li>
                  <Link to="/article/streaming-csv-imports">
                    Import a 50 GB CSV with 512 MB of memory{' '}
                    <ArrowRight size={15} />
                  </Link>
                </li>
                <li>
                  <Link to="/article/nodejs-event-loop">
                    Event loop interview questions <ArrowRight size={15} />
                  </Link>
                </li>
              </ul>
            </div>
          )}
          <StageView key={stage.id + attempt} stage={stage} />
        </div>
      </div>
    </section>
  )
}
