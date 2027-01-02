import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import {
  pathStages,
  type StageId,
} from '../content/backend-foundations/runtime-path'

type RuntimePathState = {
  readonly passed: readonly StageId[]
  readonly pass: (stage: StageId) => void
  readonly reset: () => void
}

const storageKey = 'nodejs-runtime-path'

/** Browser storage can hold stages from an older release or edited data, so keep only known ids. */
function savedStages(saved: unknown): StageId[] {
  if (!saved || typeof saved !== 'object' || !('passed' in saved)) return []
  const { passed } = saved
  if (!Array.isArray(passed)) return []
  return pathStages.map(({ id }) => id).filter((id) => passed.includes(id))
}

/** Stages the reader has passed, saved in this browser. */
export const useRuntimePath = create<RuntimePathState>()(
  persist(
    (set) => ({
      passed: [],
      pass: (stage) =>
        set(({ passed }) =>
          passed.includes(stage) ? { passed } : { passed: [...passed, stage] },
        ),
      reset: () => set({ passed: [] }),
    }),
    {
      name: storageKey,
      merge: (saved, current) => ({ ...current, passed: savedStages(saved) }),
    },
  ),
)

/** Picks up stages passed in another tab. Returns a cleanup function. */
export function syncRuntimePath(): () => void {
  function update(event: StorageEvent) {
    if (event.key === storageKey) void useRuntimePath.persist.rehydrate()
  }
  window.addEventListener('storage', update)
  return () => window.removeEventListener('storage', update)
}
