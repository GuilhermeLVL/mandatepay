import { Check } from 'lucide-react'

const STEPS = [
  { label: 'Rules', hint: 'What an agent may do alone' },
  { label: 'Task', hint: 'Give an agent something to do' },
  { label: 'Decision', hint: 'Step in when it stops' },
  { label: 'Result', hint: 'See what happened, keep the proof' },
] as const

export type Step = 1 | 2 | 3 | 4

/** Where you are in the one path through the console: rules, task, decision, result. */
export function Stepper({
  current,
  finished = false,
  onStep,
}: {
  current: Step
  // The last step counts as done once a run has ended.
  finished?: boolean
  // Steps you can jump back to. Left out, the bar only shows progress.
  onStep?: Partial<Record<Step, () => void>>
}) {
  return (
    <ol className="relative grid grid-cols-4" aria-label="Steps">
      <li aria-hidden className="absolute top-4 right-[12.5%] left-[12.5%] h-0.5 bg-line">
        <div
          className="track-fill h-full bg-brand-deep"
          style={{ transform: `scaleX(${(current - 1) / (STEPS.length - 1)})` }}
        />
      </li>
      {STEPS.map((step, i) => {
        const n = (i + 1) as Step
        const done = n < current || (finished && n === current)
        const here = n === current && !done
        const jump = onStep?.[n]
        const body = (
          <>
            <span
              className={`station grid size-8 place-items-center rounded-full border-2 text-sm font-bold ${
                done
                  ? 'border-brand-deep bg-brand-deep text-white'
                  : here
                    ? 'station-live border-brand bg-sheet text-brand'
                    : 'border-line bg-sheet text-muted'
              }`}
            >
              {done ? <Check className="size-4" aria-hidden /> : n}
            </span>
            <span
              className={`mt-1.5 text-sm font-semibold ${here || done ? 'text-brand-deep' : 'text-muted'}`}
            >
              {step.label}
            </span>
            <span className="hidden text-xs text-muted sm:block">{step.hint}</span>
          </>
        )
        return (
          <li key={step.label} aria-current={here ? 'step' : undefined} className="relative">
            {jump ? (
              <button
                onClick={jump}
                className="flex w-full flex-col items-center px-1 text-center hover:[&>span:nth-child(2)]:text-brand"
              >
                {body}
              </button>
            ) : (
              <div className="flex flex-col items-center px-1 text-center">{body}</div>
            )}
          </li>
        )
      })}
    </ol>
  )
}
