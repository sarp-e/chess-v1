// Merges src/i18n/delta/<code>.json ({ key: translation } for keys missing from
// that locale) into src/i18n/locales/<code>.ts, in en.ts order and under the
// matching section comment. Existing lines are never changed.
//   npx tsx scripts/merge-locale-delta.ts <code>
import { readFileSync, writeFileSync } from 'node:fs'

const code = process.argv[2]
if (!code) throw new Error('usage: npx tsx scripts/merge-locale-delta.ts <code>')
const dir = new URL('../src/i18n/', import.meta.url)
const localePath = new URL(`locales/${code}.ts`, dir)
const delta: Record<string, string> = JSON.parse(readFileSync(new URL(`delta/${code}.json`, dir), 'utf8'))

const KEY = /^\s*'([^']+)':/
const SECTION = /^\s*\/\/ /

// en.ts: key order, the section comment each key sits under, and English text.
const { en } = await import('../src/i18n/en.ts')
const enKeys: string[] = []
const sectionOf: Record<string, string> = {}
let section = ''
for (const line of readFileSync(new URL('en.ts', dir), 'utf8').split('\n')) {
  if (SECTION.test(line) && line.startsWith('  ')) section = line.trim()
  const m = KEY.exec(line)
  if (m) { enKeys.push(m[1]); sectionOf[m[1]] = section }
}

const unknown = Object.keys(delta).filter(k => !(k in sectionOf))
if (unknown.length) throw new Error(`keys not in en.ts, nothing written:\n  ${unknown.join('\n  ')}`)

const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort().join()
const mismatched = Object.keys(delta).filter(k => placeholders(delta[k]) !== placeholders(en[k as keyof typeof en]))
if (mismatched.length) throw new Error(`placeholders differ from English, nothing written:\n  ${mismatched.join('\n  ')}`)
const quote = (v: string) =>
  /['\\\n\r]/.test(v) ? JSON.stringify(v) : `'${v}'` // "…" for apostrophes, as TRANSLATING.md says

const lines = readFileSync(localePath, 'utf8').split('\n')
const lineOf = (key: string) => lines.findIndex(l => KEY.exec(l)?.[1] === key)
let added = 0
for (const [i, key] of enKeys.entries()) {
  if (!(key in delta)) continue
  if (lineOf(key) !== -1) { console.warn(`skip ${key}: already in ${code}.ts`); continue }
  const entry = `  '${key}': ${quote(delta[key])},`
  const prev = enKeys.slice(0, i).reverse().find(k => lineOf(k) !== -1)
  const firstInSection = !prev || sectionOf[prev] !== sectionOf[key]
  const comment = lines.findIndex(l => l.trim() === sectionOf[key])
  if (firstInSection && comment !== -1) lines.splice(comment + 1, 0, entry)
  else if (firstInSection) {
    const at = prev ? lineOf(prev) + 1 : lines.findIndex(l => l.startsWith('export default {')) + 1
    // Exactly one blank line between sections: add one before (if not first) and after (if a section follows directly).
    lines.splice(at, 0, ...(prev ? [''] : []), `  ${sectionOf[key]}`, entry, ...(lines[at]?.startsWith('  //') ? [''] : []))
  } else lines.splice(lineOf(prev) + 1, 0, entry)
  added++
}
writeFileSync(localePath, lines.join('\n'))
console.log(`${code}: merged ${added} key(s)`)
