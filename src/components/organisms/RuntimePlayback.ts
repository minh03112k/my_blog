import { createContext } from 'react'

/** Suspend player timers while the reader looks up a term, keeping the current frame mounted. */
export const RuntimePlaybackPaused = createContext(false)
