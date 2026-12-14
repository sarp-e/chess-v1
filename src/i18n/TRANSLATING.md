# Translating

English (`en.ts`) is the source of truth. Each other language is one file,
`src/i18n/locales/<code>.ts`, where `<code>` is the key in `languages.ts`
exactly as written (case included: `zh-CN`, `pt-PT`, `mni-Mtei`).
A language appears in the picker as soon as its file exists; nothing else needs editing.

## File format

```ts
import type { TKey } from '../en'

// <Language name in English>. Checked against `TKey`: a missing or extra key fails the build.
export default {
  // Navigation
  'nav.play': '…',
  // …every key from en.ts…
} satisfies Record<TKey, string>
```

`locales/es.ts` is a complete example.

## Rules

- **Same keys, same order, same section comments as `en.ts`.** Copy `en.ts` and replace only the values. Do not add, drop or rename keys.
- **Keep `{placeholders}` exactly** (`{n}`, `{price}`, `{item}`, `{tokens}`): same spelling, untranslated. You may move them within the sentence.
- **Keep symbols and emoji**: `🪙`, `→`, `·`, `…`, `—`, `+`, and numbers such as `40`, `4 MB`, `3-20`.
- **Do not translate names**: `Bauhaus` (piece set). The app name "Chess" in the navbar is not in the dictionary.
- **Use the standard chess terminology of the language** (the terms used by its national chess federation / chess books): king, queen, rook, bishop, knight, pawn, check, checkmate, stalemate, draw, resign, rematch, premove, puzzle, legal moves, White/Black (the sides).
- **Keep strings short.** Buttons, tabs and the navbar have little room; aim for roughly the English length. Prefer the short common form over a literal translation.
- **Informal, friendly tone** (e.g. `tú`, not `usted`) where the language distinguishes, unless that is unusual for apps in that language.
- Use the language's own script and punctuation (e.g. `«»`, `؟`, `。`). For right-to-left languages just write the text naturally; layout direction is handled by the app.
- Quote with single quotes; use `"…"` around a value that contains an apostrophe, or escape it as `\'`.

## Verify

```
npx tsc -b
```

A missing key, an extra key or a typo in a key is a compile error pointing at your file.
