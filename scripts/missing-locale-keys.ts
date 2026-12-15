// Lists en.ts keys missing from each locale and writes src/i18n/delta/_todo.json
// ({ key: English } for every key missing from at least one locale).
//   npx tsx scripts/missing-locale-keys.ts         # summary + _todo.json
//   npx tsx scripts/missing-locale-keys.ts <code>  # { key: English } missing from one locale
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { en } from '../src/i18n/en.ts'

const dir = new URL('../src/i18n/', import.meta.url)
const KEY = /^\s*'([^']+)':/gm
const missingIn = (code: string) => {
  const have = new Set([...readFileSync(new URL(`locales/${code}.ts`, dir), 'utf8').matchAll(KEY)].map(m => m[1]))
  return (Object.keys(en) as (keyof typeof en)[]).filter(k => !have.has(k))
}
const pick = (keys: (keyof typeof en)[]) => Object.fromEntries(keys.map(k => [k, en[k]]))

const one = process.argv[2]
if (one) {
  console.log(JSON.stringify(pick(missingIn(one)), null, 2))
} else {
  const all = new Set<keyof typeof en>()
  for (const file of readdirSync(new URL('locales/', dir)).sort()) {
    const code = file.replace(/\.ts$/, '')
    const missing = missingIn(code)
    missing.forEach(k => all.add(k))
    if (missing.length) console.log(`${code}: ${missing.length} missing`)
  }
  mkdirSync(new URL('delta/', dir), { recursive: true })
  const todo = (Object.keys(en) as (keyof typeof en)[]).filter(k => all.has(k))
  writeFileSync(new URL('delta/_todo.json', dir), JSON.stringify(pick(todo), null, 2) + '\n')
  console.log(`${todo.length} key(s) -> src/i18n/delta/_todo.json`)
}
