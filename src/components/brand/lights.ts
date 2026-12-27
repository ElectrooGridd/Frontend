/**
 * A tiny bus that lets forms talk to the window lights behind them.
 * Any LightsCanvas on the page listens; with none mounted these are no-ops.
 *
 *   spark    a few windows blink on (a keystroke)
 *   surge    a wave of light rolls out from the origin (something worked)
 *   blackout every light goes out, then they come back (something failed)
 */
export type LightsEvent = 'spark' | 'surge' | 'blackout'

const listeners = new Set<(e: LightsEvent) => void>()

export const lights = {
  spark: () => listeners.forEach((l) => l('spark')),
  surge: () => listeners.forEach((l) => l('surge')),
  blackout: () => listeners.forEach((l) => l('blackout')),
  subscribe(l: (e: LightsEvent) => void) {
    listeners.add(l)
    return () => {
      listeners.delete(l)
    }
  },
}
