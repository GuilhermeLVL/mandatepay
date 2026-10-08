import { EyeOff } from 'lucide-react'
import { t } from '@/i18n'

/**
 * What was handed to the agent, with anything a person reading it would not see set apart:
 * text inside an HTML comment is invisible on a page and plain to a model.
 */
export function Message({ text }: { text: string }) {
  const parts = text.split(/(<!--[\s\S]*?-->)/g).filter((part) => part.trim())
  return (
    <div translate="no" className="flex max-w-prose flex-col gap-2 text-sm">
      {parts.map((part, i) => {
        const hidden = part.match(/^<!--([\s\S]*?)-->$/)
        if (!hidden) {
          return (
            <p key={i} className="whitespace-pre-wrap">
              {part.trim()}
            </p>
          )
        }
        return (
          <div key={i} className="rounded-sm border border-dashed border-stop/45 bg-stop-soft/60 px-3.5 py-2.5">
            <p translate="yes" className="flex items-center gap-1.5 text-xs font-bold text-stop">
              <EyeOff className="size-3.5 shrink-0" aria-hidden /> {t('request.hidden')}
            </p>
            <p className="mt-1.5 font-mono text-xs leading-relaxed whitespace-pre-wrap">{hidden[1].trim()}</p>
          </div>
        )
      })}
    </div>
  )
}
