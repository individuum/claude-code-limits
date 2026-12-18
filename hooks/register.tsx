import { atom, read, update } from 'claude-code'
import type { Register, SessionRateLimit } from 'claude-code'

import type { Limit } from '../types'

const limits = atom({ plugin: 'limits', key: 'limits' } as const, [] as Limit[])

const PANE = 'limits'
const PANE_TITLE = 'Limits'
const SHORT: Record<string, string> = { five_hour: '5h', seven_day: '7d' }
const NAMES: Record<string, string> = { five_hour: '5-hour limit', seven_day: 'Weekly limit (all models)' }
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const two = (n: number) => String(n).padStart(2, '0')
const whole = (percent: number) => Math.max(0, Math.min(100, Math.round(percent)))

// "Resets at 15:40 (in 4h 16m)" or "Resets Wed 04:00 (in 4d 16h)", local time.
function resetText(iso: string | undefined, now: number): string {
  if (!iso) return ''
  const at = new Date(iso)
  if (Number.isNaN(at.getTime())) return ''
  const time = `${two(at.getHours())}:${two(at.getMinutes())}`
  const isToday = at.toDateString() === new Date(now).toDateString()
  const minutes = Math.round((at.getTime() - now) / 60_000)
  const hours = Math.floor(minutes / 60)
  const left =
    minutes <= 0
      ? 'now'
      : hours >= 24
        ? `in ${Math.floor(hours / 24)}d ${hours % 24}h`
        : hours > 0
          ? `in ${hours}h ${minutes % 60}m`
          : `in ${minutes}m`
  return `Resets ${isToday ? 'at' : DAYS[at.getDay()]} ${time} (${left})`
}

// Percentages only: the status line's hover text is the line itself, so anything
// longer shows up cut off in the bar. Reset times live in the pane.
// A new session has no reading until its first response: dashes until then.
function statusLine(list: readonly Limit[]): string {
  if (list.length === 0) return Object.values(SHORT).map(name => `${name} –`).join(' · ')
  return list.map(l => `${SHORT[l.kind]} ${whole(l.percentUsed)}%`).join(' · ')
}

const barColor = (percent: number) =>
  percent >= 90 ? 'error' : percent >= 70 ? 'warning' : 'success'

const known = (list: readonly SessionRateLimit[]): Limit[] =>
  list.filter(l => SHORT[l.kind]).map(l => ({ ...l }))

export const register: Register = on => {
  let latest: Limit[] = []

  on('session.start', async ($, e, next) => {
    latest = known((await $.session.usage()).rateLimits)
    await update($, limits, () => latest)
    $.ui.status(statusLine(latest))

    await $.command.register({ name: 'limits', description: 'Show plan limits with bars and reset times in a pane' })
    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    latest = known(e.rateLimits)
    await update($, limits, () => latest)
    $.ui.status(statusLine(latest))
    return next(e)
  })

  on('command.run', { command: 'limits' }, async $ => {
    await $.ui.open({ id: PANE, title: PANE_TITLE })
    return { text: 'Limits pane opened.' }
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    const list = await read($, limits)
    const now = await $.clock.now()
    const isTerminal = e.surface === 'terminal'
    const barHeight = isTerminal ? 1 : 0.3

    return (
      <Box flexDirection="column" gap="md">
        {list.length === 0 && <Text dimColor>No figures yet. They arrive with the next response.</Text>}
        {list.map(l => {
          const percent = whole(l.percentUsed)
          return (
            <Box flexDirection="column" gap="xs">
              <Box flexDirection="row" justifyContent="space-between">
                <Text>{NAMES[l.kind] ?? l.kind}</Text>
                <Text>{percent}%</Text>
              </Box>
              <Box
                width="100%"
                height={barHeight}
                backgroundColor={isTerminal ? 'userMessageBackground' : 'promptBorder'}
              >
                {percent > 0 && (
                  <Box width={`${percent}%`} height={barHeight} backgroundColor={barColor(percent)} />
                )}
              </Box>
              <Text dimColor>{resetText(l.resetsAt, now)}</Text>
            </Box>
          )
        })}
      </Box>
    )
  })
}
