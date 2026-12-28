import { lessonSlug } from '../../content/backend-foundations'
import { useState, type ReactElement } from 'react'
import { Link } from 'react-router'
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react'
import { interviewDiagrams as diagrams } from './interview-diagram-catalog'
import './InterviewDiagrams.css'

/** Each selection starts a fresh exercise without affecting the chapter's own state. */
export function InterviewDiagrams(): ReactElement {
  const [index, setIndex] = useState(0)
  const { View, slug, name: currentName } = diagrams[index] ?? diagrams[0]
  return (
    <section
      className="diagram-picker"
      aria-label="Interactive interview diagrams"
    >
      <div className="diagram-toolbar">
        <label htmlFor="interview-diagram">
          Interactive diagrams{' '}
          <span>
            {index + 1} / {diagrams.length}
          </span>
        </label>
        <select
          id="interview-diagram"
          value={index}
          onChange={(e) => setIndex(e.currentTarget.selectedIndex)}
        >
          {diagrams.map(({ name, slug }, i) => (
            <option key={slug} value={i}>
              {name}
            </option>
          ))}
        </select>
        <button
          type="button"
          aria-label="Previous diagram"
          onClick={() =>
            setIndex((index + diagrams.length - 1) % diagrams.length)
          }
        >
          <ChevronLeft />
        </button>
        <button
          type="button"
          aria-label="Next diagram"
          onClick={() => setIndex((index + 1) % diagrams.length)}
        >
          <ChevronRight />
        </button>
      </div>
      <output className="diagram-status" aria-atomic="true">
        {currentName}, diagram {index + 1} of {diagrams.length}
      </output>
      <View key={slug} />
      <Link className="mr-6" to={'/article/' + lessonSlug(slug)}>
        Learn the concept <ArrowRight size={17} aria-hidden="true" />
      </Link>
      <Link to={`/article/${slug}`}>
        Practice this question <ArrowRight size={17} aria-hidden="true" />
      </Link>
    </section>
  )
}
