// What went wrong with a call to the server, in words for the person who made it. The server's
// own sentences pass through; the checks of the framework ("String should have at most 80
// characters") are said again with the name of the field, so they can be put in the language of
// the page and the person knows where to look.

interface Check {
  type?: string
  loc?: (string | number)[]
  msg?: string
  ctx?: Record<string, unknown>
}

// The fields a person fills in, by the name the server gives them.
const FIELD: Record<string, string> = {
  name: 'Name',
  summary: 'What the agent asks',
  amount: 'Amount',
  currency: 'Currency',
  recipient: 'Who receives',
  message: 'Message',
  note: 'Note',
  approver: 'Approver',
  forward_to: 'Group',
  agent: 'Agent',
  alone_below: 'Amount it may handle alone',
  fields: 'Fields of yours',
  max_per_transaction: 'Limit per purchase',
  daily_budget: 'Daily budget',
  total_budget: 'Total budget',
  auto_approve_below: 'Amount it pays on its own',
  dispute_amount: 'Disputed amount',
  scopes: 'Permissions',
  expires_in_days: 'Days until it expires',
  task: 'Task',
}

function fieldOf(check: Check): string {
  // The last name on the way to the value: ["body", "fields", "invoice_number"] is that key.
  const names = (check.loc ?? []).filter((part): part is string => typeof part === 'string' && part !== 'body')
  const last = names.at(-1)
  if (!last) return 'A value'
  if (names.length > 1 && names[0] === 'fields') return `Field '${last}'`
  return FIELD[last] ?? `'${last}'`
}

function sentence(check: Check): string {
  const field = fieldOf(check)
  const ctx = check.ctx ?? {}
  switch (check.type) {
    case 'missing':
      return `${field} is missing.`
    case 'string_too_long':
      return `${field} is too long (at most ${ctx.max_length} characters).`
    case 'string_too_short':
      return `${field} is missing.`
    case 'too_long':
      return `${field} has too many items (at most ${ctx.max_length}).`
    case 'too_short':
      return `${field} is missing.`
    case 'greater_than':
      return `${field} must be more than ${ctx.gt}.`
    case 'greater_than_equal':
      return `${field} must be at least ${ctx.ge}.`
    case 'less_than':
      return `${field} must be less than ${ctx.lt}.`
    case 'less_than_equal':
      return `${field} must be at most ${ctx.le}.`
    case 'decimal_max_places':
      return `${field} has too many decimal places (at most ${ctx.decimal_places}).`
    case 'decimal_max_digits':
    case 'decimal_whole_digits':
      return `${field} is too large.`
    case 'decimal_parsing':
    case 'decimal_type':
    case 'int_parsing':
    case 'float_parsing':
      return `${field} must be a number.`
    case 'string_pattern_mismatch':
    case 'literal_error':
    case 'enum':
      return `${field} is not one of the values accepted.`
    case 'value_error':
      // A check the server wrote itself: its sentence, without the framework's prefix.
      return (check.msg ?? '').replace(/^Value error, /, '')
    default:
      return check.msg ? `${field}: ${check.msg}` : `${field} is not valid.`
  }
}

/** One message for a response that was not a success. `body` is its JSON, when it had one. */
export function problem(status: number, body: unknown): string {
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string' && detail) return detail
  if (Array.isArray(detail) && detail.length) return [...new Set(detail.map(sentence))].join(' ')
  if (status === 401) return 'Sign in again to carry on.'
  if (status === 403) return 'You are not allowed to do this.'
  if (status === 404) return 'It is no longer there. Reload the page.'
  if (status === 429) return 'Too many requests at once. Wait a moment and try again.'
  if (status >= 500) return `The server had a problem (${status}). Try again in a moment.`
  return `The request was refused (${status}).`
}

/** The message for a call that never got an answer. */
export const UNREACHABLE = 'The server did not answer. Check that it is running and try again.'
