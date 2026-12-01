/**
 * Turns a renderer error into something a person can read.
 *
 * The renderer joins every problem with "; ", so one document with many
 * undeclared tokens comes back as hundreds of near-identical lines. This
 * splits them, drops repeats, folds every undeclared token and text style into
 * one line that names them, and caps what is left.
 */

/** How many lines the note shows before "and N more". */
export const MAX_LINES = 8
/** How many names a folded line lists before "and N more". */
export const MAX_NAMES = 12

const UNDECLARED_TOKEN = /uses token '(\$?[^']+)', which is not declared/
const UNDECLARED_STYLE = /uses text style '([^']+)', which is not declared/

export interface ErrorSummary {
  /** The lines to show, already folded and capped. */
  lines: string[]
  /** How many problems are left out of `lines`. */
  more: number
}

export function summarizeError(message: string, maxLines = MAX_LINES): ErrorSummary {
  const seen = new Set<string>()
  const tokens: string[] = []
  const styles: string[] = []
  const rest: string[] = []

  for (const raw of message.split('; ')) {
    const line = raw.trim()
    if (!line || seen.has(line)) continue
    seen.add(line)
    const token = UNDECLARED_TOKEN.exec(line)
    if (token) {
      const name = token[1].startsWith('$') ? token[1] : `$${token[1]}`
      if (!tokens.includes(name)) tokens.push(name)
      continue
    }
    const style = UNDECLARED_STYLE.exec(line)
    if (style) {
      if (!styles.includes(style[1])) styles.push(style[1])
      continue
    }
    rest.push(line)
  }

  const lines: string[] = []
  if (tokens.length) lines.push(fold(tokens.length === 1 ? 'Undeclared token' : `${tokens.length} undeclared tokens`, tokens))
  if (styles.length) lines.push(fold(styles.length === 1 ? 'Undeclared text style' : `${styles.length} undeclared text styles`, styles))
  lines.push(...rest)

  const cap = Math.max(1, maxLines)
  if (lines.length <= cap) return { lines, more: 0 }
  return { lines: lines.slice(0, cap), more: lines.length - cap }
}

function fold(label: string, names: string[]): string {
  const shown = names.slice(0, MAX_NAMES).join(', ')
  const extra = names.length - MAX_NAMES
  return `${label}: ${shown}${extra > 0 ? `, and ${extra} more` : ''}`
}
