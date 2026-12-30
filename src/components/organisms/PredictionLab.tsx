import { useState, type ReactElement } from 'react'
import { Terminal } from 'lucide-react'
import type { TrainingDay } from '../../data/training-week'
import './PredictionLab.css'

/** Compares predictions locally and offers the selected script for Node.js. */
export function PredictionLab({
  day,
  dayNumber,
}: {
  readonly day: TrainingDay
  readonly dayNumber: number
}): ReactElement {
  const [selected, setSelected] = useState<0 | 1>(0)
  const [answer, setAnswer] = useState<string>()
  const scenario = day.scenarios[selected]
  const { source } = scenario
  const filename = `day-${dayNumber}-case-${selected + 1}.mjs`
  const options = [
    day.scenarios[1].output,
    day.distractor,
    day.scenarios[0].output,
  ].sort()
  return (
    <section className="prediction">
      <h2>
        <Terminal size={22} /> Predict the output
      </h2>
      <p>Compare both cases. Choose what Node.js prints, in order.</p>
      <div className="script">
        <fieldset aria-label="Example case">
          {day.scenarios.map((item, index) => (
            <button
              type="button"
              key={item.label}
              aria-pressed={selected === index}
              onClick={() => {
                setSelected(index === 0 ? 0 : 1)
                setAnswer(undefined)
              }}
            >
              {item.label}
            </button>
          ))}
        </fieldset>
        <pre>
          <code>{source}</code>
        </pre>
      </div>
      <fieldset className="output-options" aria-label="Possible outputs">
        {options.map((output) => (
          <button
            key={output}
            type="button"
            aria-pressed={answer === output}
            onClick={() => setAnswer(output)}
          >
            <code>{output}</code>
          </button>
        ))}
      </fieldset>
      <div aria-live="polite">
        {answer !== undefined && (
          <div className="prediction-result">
            <strong>
              {answer === scenario.output
                ? 'Correct.'
                : 'Check the output again.'}
            </strong>
            <pre>{scenario.output}</pre>
            {scenario.reason}
          </div>
        )}
      </div>
      <p className="run-locally">
        <a
          download={filename}
          href={`data:text/javascript;charset=utf-8,${encodeURIComponent(source)}`}
        >
          Download {filename}
        </a>{' '}
        and run <code>node {filename}</code> with Node.js 22 to verify the
        result. The browser compares your choice with the expected output.
      </p>
    </section>
  )
}
