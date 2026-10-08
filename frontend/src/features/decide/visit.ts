const KEY = 'mandatepay.welcomed'

/** True until the visitor has started something in the console once on this device. */
export function firstVisit(): boolean {
  try {
    return localStorage.getItem(KEY) === null
  } catch {
    return false
  }
}

export function rememberVisit() {
  try {
    localStorage.setItem(KEY, '1')
  } catch {
    // Not remembered; the introduction shows again next visit.
  }
}
