import { useState } from 'react'
import { api, setApproverCode, type Me } from './api'

/** Approver sign-in, shown only when the backend requires a code to approve. */
export function SignIn({
  me,
  onChange,
  onError,
}: {
  me: Me
  onChange: (me: Me) => void
  onError: (message: string | null) => void
}) {
  const [code, setCode] = useState('')

  async function apply(next: string) {
    setApproverCode(next)
    const fresh = await api.me()
    if (next && !fresh.approver) {
      setApproverCode('')
      onError('That approver code was not recognised.')
    } else {
      onError(null)
      setCode('')
    }
    onChange(fresh)
  }

  if (me.approver) {
    return (
      <span className="flex items-center gap-2 text-sm">
        <span className="font-semibold text-brand-deep">Approving as {me.approver}</span>
        <button className="text-muted underline hover:text-ink" onClick={() => apply('')}>
          Sign out
        </button>
      </span>
    )
  }
  return (
    <form
      className="flex items-center gap-2"
      onSubmit={(e) => {
        e.preventDefault()
        if (code) apply(code)
      }}
    >
      <label className="sr-only" htmlFor="approver-code">
        Approver code
      </label>
      <input
        id="approver-code"
        type="password"
        autoComplete="off"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="Approver code"
        className="w-36 rounded-full border border-line bg-white px-3 py-1.5 text-sm"
      />
      <button
        type="submit"
        className="pressable rounded-full bg-brand px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-deep"
      >
        Sign in
      </button>
    </form>
  )
}
