import { Link } from 'react-router'
import { ArrowLeft } from 'lucide-react'
import { AsyncCallMap } from '../components/organisms/AsyncCallMap'
import './AsyncLab.css'

/** Explore one successful pair of database calls, including the saved state between turns. */
export function AsyncLab() {
  return (
    <section className="async-lab">
      <Link to="/article/learn-nodejs-event-loop?section=async-map">
        <ArrowLeft size={15} /> Event loop lesson
      </Link>
      <h1>
        Where does <code>await</code> go?
      </h1>
      <p>
        V8 saves the paused call on the heap. A microtask resumes it when the
        awaited promise settles.
      </p>
      <AsyncCallMap />
      <footer>
        Illustration with two database connections. Only the relevant frames and
        jobs are shown.{' '}
        <a href="https://v8.dev/blog/fast-async">Read V8’s explanation ↗</a>
      </footer>
    </section>
  )
}
