import { createHashRouter } from 'react-router'
import { RootRoute } from './RootRoute'
import { HomePage } from '../pages/HomePage'
import { AboutPage } from '../pages/AboutPage'
import { NotFoundPage } from '../pages/NotFoundPage'

/** Central route table; hash URLs work on static hosts without rewrites. */
export const router = createHashRouter([
  {
    Component: RootRoute,
    children: [
      {
        path: 'nodejs-runtime/path',
        lazy: async () => ({
          Component: (await import('../pages/RuntimePath')).RuntimePath,
        }),
      },
      {
        path: 'nodejs-runtime/:example?',
        lazy: async () => ({
          Component: (await import('../pages/NodeRuntime')).NodeRuntime,
        }),
      },
      {
        path: 'async-lab',
        lazy: async () => ({
          Component: (await import('../pages/AsyncLab')).AsyncLab,
        }),
      },
      { index: true, Component: HomePage },
      { path: 'about', Component: AboutPage },
      {
        path: 'training/:day?',
        lazy: async () => {
          const { TrainingPage } = await import('../pages/TrainingPage')
          return { Component: TrainingPage }
        },
      },
      {
        path: 'article/:slug',
        lazy: async () => {
          const { ArticleRoute } = await import('./ArticleRoute')
          return { Component: ArticleRoute }
        },
      },
      { path: '*', Component: NotFoundPage },
    ],
  },
])
