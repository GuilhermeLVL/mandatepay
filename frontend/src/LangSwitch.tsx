import { Languages } from 'lucide-react'
import { LANGUAGES, setLang, useLang, type Lang } from './i18n'

/** Picks the interface language. The choice is remembered on this device. */
export function LangSwitch() {
  const lang = useLang()
  return (
    <label className="flex items-center gap-1.5 text-sm text-muted">
      <Languages className="size-4" aria-hidden />
      <select
        aria-label="Language"
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="rounded-full border border-line bg-sheet px-2 py-1 text-sm font-semibold text-brand-deep"
      >
        {Object.entries(LANGUAGES).map(([code, name]) => (
          <option key={code} value={code}>
            {name}
          </option>
        ))}
      </select>
    </label>
  )
}
