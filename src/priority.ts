import type { Tone } from 'orca'

// 上にあるものほど優先度が高い。prefixが表示名の先頭に付き、Orcaの名前順でこの並びになる
export const LEVELS = [
  { value: 'high', label: 'High', tone: 'danger', prefix: '1 ' },
  { value: 'medium', label: 'Medium', tone: 'warning', prefix: '2 ' },
  { value: 'low', label: 'Low', tone: 'accent', prefix: '3 ' },
  { value: 'none', label: 'None', tone: 'neutral', prefix: '' }
] as const satisfies readonly { value: string; label: string; tone: Tone; prefix: string }[]

export type Priority = (typeof LEVELS)[number]['value']

export function levelOf(priority: Priority) {
  return LEVELS.find((level) => level.value === priority) ?? LEVELS[LEVELS.length - 1]
}

/** '1 creat' → { priority: 'high', name: 'creat' } */
export function parseName(displayName: string): { priority: Priority; name: string } {
  const level = LEVELS.find(({ prefix }) => prefix && displayName.startsWith(prefix))
  const name = displayName.slice(level?.prefix.length ?? 0).trim()
  return level && name
    ? { priority: level.value, name }
    : { priority: 'none', name: displayName }
}

/** 今の番号を外してから、新しい番号を付ける。'1 creat' + low → '3 creat' */
export function withPriority(displayName: string, priority: Priority): string {
  return levelOf(priority).prefix + parseName(displayName).name
}

/** 優先度の高い順。同じ優先度の中は名前順 */
export function sortByPriority<T extends { name: string; priority: Priority }>(
  list: readonly T[]
): T[] {
  const rank = (ws: T) => LEVELS.indexOf(levelOf(ws.priority))
  return [...list].sort((a, b) => rank(a) - rank(b) || a.name.localeCompare(b.name))
}
