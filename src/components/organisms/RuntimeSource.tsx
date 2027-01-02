import { useLayoutEffect, useRef, type ReactElement } from 'react'
import './RuntimeSource.css'

/** Numbered JavaScript excerpt. Lines start at one. Zero leaves the listing unhighlighted during runtime-only steps. */
export function RuntimeSource({
  source,
  line,
  workerLine,
}: {
  readonly source: string
  readonly line: number
  readonly workerLine?: number | undefined
}): ReactElement {
  const listing = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const box = listing.current
    const active = box?.querySelector<HTMLElement>('[aria-current]')
    if (!box || !active) return
    const worker = box.querySelector<HTMLElement>('[data-worker]')
    const reveal = () => {
      // The worker line stays pinned below the main script when both threads run.
      const height = box.clientHeight - (worker?.offsetHeight ?? 0)
      if (
        active.offsetTop < box.scrollTop ||
        active.offsetTop + active.offsetHeight > box.scrollTop + height
      )
        box.scrollTop = active.offsetTop - height / 2
    }
    reveal()
    const resize = new ResizeObserver(reveal)
    resize.observe(box)
    return () => resize.disconnect()
  }, [line, source, workerLine])
  return (
    <section
      ref={listing}
      className="lab-source"
      aria-label="Example source code"
      // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Keyboard users need to scroll the listing before stepping.
      tabIndex={0}
    >
      {source.split('\n').map((text, i) => (
        <div
          key={i}
          aria-current={line === i + 1 ? 'step' : undefined}
          data-line={i + 1}
          data-worker={workerLine === i + 1 || undefined}
        >
          <span>
            {text
              .split(
                /('[^']*'|\b(?:const|function|async|await|new|throw|if|return)\b|\b\w+(?=\())/g,
              )
              .map((token, j) =>
                j % 2 === 0 ? (
                  token
                ) : (
                  <span
                    key={j}
                    className={
                      token.startsWith("'")
                        ? 'text-(--mint)'
                        : /^(const|function|async|await|new|throw|if|return)$/.test(
                              token,
                            )
                          ? 'text-(--violet)'
                          : 'text-(--amber)'
                    }
                  >
                    {token}
                  </span>
                ),
              )}
          </span>
        </div>
      ))}
    </section>
  )
}
