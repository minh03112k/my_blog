import type { ReactElement } from 'react'
import { Check, X } from 'lucide-react'
import type { Question } from '../../content/backend-foundations/runtime-path'
import './RuntimeQuestion.css'

/** Shows one prediction. The first pick is final and reveals why each choice is right or wrong. */
export function RuntimeQuestion({
  question,
  picked,
  onPick,
}: {
  readonly question: Question
  readonly picked: number | undefined
  readonly onPick: (choice: number) => void
}): ReactElement {
  const choice = picked === undefined ? undefined : question.choices[picked]
  const right = question.choices[question.answer]
  return (
    <fieldset className="runtime-question">
      <legend>{question.prompt}</legend>
      {question.choices.map(({ text }, i) => {
        const result =
          choice === undefined
            ? undefined
            : i === question.answer
              ? 'right'
              : i === picked
                ? 'wrong'
                : undefined
        return (
          <button
            key={text}
            type="button"
            aria-pressed={i === picked}
            aria-disabled={choice !== undefined}
            data-result={result}
            onClick={() => {
              if (choice === undefined) onPick(i)
            }}
          >
            {text}
            {result === 'right' && (
              <Check size={16} aria-label="Right answer" />
            )}
            {result === 'wrong' && <X size={16} aria-label="Wrong answer" />}
          </button>
        )
      })}
      <output>
        {choice && (
          <span>
            <strong>{choice === right ? 'Right.' : 'Not quite.'}</strong>{' '}
            {choice.why}
            {choice !== right && ' ' + right.why}
          </span>
        )}
      </output>
    </fieldset>
  )
}
