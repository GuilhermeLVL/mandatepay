import { CircleX, EyeOff, Hand } from 'lucide-react'

/**
 * What was handed to the agent, with anything a person reading it would not see set apart:
 * text inside an HTML comment is invisible on a page and plain to a model.
 */
export function Message({ text }: { text: string }) {
  const parts = text.split(/(<!--[\s\S]*?-->)/g).filter((part) => part.trim())
  return (
    <div className="mt-2 max-w-prose space-y-2 text-sm text-ink">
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
            <div key={i} className="enter rounded-lg border border-dashed border-stop/45 bg-stop-soft/60 px-3.5 py-2.5">
              <p className="flex items-center gap-1.5 text-xs font-semibold tracking-wide text-stop uppercase">
                <EyeOff className="size-3.5" aria-hidden /> Hidden from a person, read by the agent
              </p>
              <p translate="no" className="mt-1.5 font-mono text-xs leading-relaxed text-ink">
                {hidden[1].trim()}
              </p>
            </div>
        )
      })}
    </div>
  )
}

/** Why a task did not go through, said once under its path. */
export function Stopped({ reason, waiting = false }: { reason: string; waiting?: boolean }) {
  // Held for a person is not a refusal: it reads as a wait, not as an error.
  const Icon = waiting ? Hand : CircleX
  return (
    <p
      className={`enter mt-5 flex gap-2.5 rounded-lg px-4 py-3 text-sm font-normal ${waiting ? 'bg-hold-soft text-hold' : 'bg-stop-soft text-stop'}`}
    >
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden />
      <span>{reason}</span>
    </p>
  )
}
