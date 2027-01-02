import type { ReactElement } from 'react'
import { Link } from 'react-router'
import { GitFork, LayoutList, Route } from 'lucide-react'
import './RuntimeTabs.css'

const views = [
  { id: 'path', label: 'Path', icon: Route, to: '/nodejs-runtime/path' },
  {
    id: 'examples',
    label: 'Examples',
    icon: LayoutList,
    to: '/nodejs-runtime',
  },
  { id: 'map', label: 'Map', icon: GitFork, to: '/nodejs-runtime/map' },
] as const

/** Switches between the three runtime pages. */
export function RuntimeTabs({
  current,
}: {
  readonly current: (typeof views)[number]['id']
}): ReactElement {
  return (
    <nav className="runtime-tabs" aria-label="Runtime views">
      {views.map(({ id, label, icon: Icon, to }) => (
        <Link
          key={id}
          to={to}
          aria-current={id === current ? 'page' : undefined}
        >
          <Icon size={16} />
          {label}
        </Link>
      ))}
    </nav>
  )
}
