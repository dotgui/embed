import { describe, expect, test } from 'bun:test'
import { MAX_LINES, MAX_NAMES, summarizeError } from './error-message'

const token = (name: string, at = 'frame') => `${at}: uses token '$${name}', which is not declared`
const style = (name: string, at = 'text') => `${at}: uses text style '${name}', which is not declared`

describe('summarizeError', () => {
  test('a single message passes through', () => {
    expect(summarizeError('failed to fetch "a.gui" (404)')).toEqual({ lines: ['failed to fetch "a.gui" (404)'], more: 0 })
  })

  test('splits on "; " and drops repeats', () => {
    expect(summarizeError('bad width; bad width; bad height').lines).toEqual(['bad width', 'bad height'])
  })

  test('folds undeclared tokens into one line, each name once', () => {
    const message = [token('primary'), token('primary', 'card'), token('surface'), 'something else'].join('; ')
    expect(summarizeError(message)).toEqual({
      lines: ['2 undeclared tokens: $primary, $surface', 'something else'],
      more: 0,
    })
  })

  test('folds undeclared text styles separately', () => {
    const message = [style('Body'), token('ink'), style('Heading')].join('; ')
    expect(summarizeError(message).lines).toEqual(['Undeclared token: $ink', '2 undeclared text styles: Body, Heading'])
  })

  test('caps the names a folded line lists', () => {
    const names = Array.from({ length: MAX_NAMES + 5 }, (_, i) => `t${i}`)
    const [line] = summarizeError(names.map((n) => token(n)).join('; ')).lines
    expect(line.startsWith(`${names.length} undeclared tokens: $t0, $t1`)).toBe(true)
    expect(line.endsWith(', and 5 more')).toBe(true)
  })

  test('caps the lines shown and counts the rest', () => {
    const message = Array.from({ length: 300 }, (_, i) => `problem ${i}`).join('; ')
    const { lines, more } = summarizeError(message)
    expect(lines).toHaveLength(MAX_LINES)
    expect(more).toBe(300 - MAX_LINES)
  })

  test('hundreds of undeclared tokens make one line', () => {
    const message = Array.from({ length: 400 }, (_, i) => token(`t${i % 40}`, `node-${i}`)).join('; ')
    const { lines, more } = summarizeError(message)
    expect(lines).toHaveLength(1)
    expect(lines[0].startsWith('40 undeclared tokens:')).toBe(true)
    expect(more).toBe(0)
  })

  test('uses no em or en dashes', () => {
    const message = [token('a'), style('B'), ...Array.from({ length: 20 }, (_, i) => `x${i}`)].join('; ')
    expect(summarizeError(message).lines.join('\n')).not.toMatch(/[–—]/)
  })
})
