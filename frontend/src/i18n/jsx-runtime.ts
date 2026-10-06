// JSX factory used by the whole app (see `jsxImportSource`): React's own, with the text of
// DOM elements passed through the current language first.
import * as React from 'react/jsx-runtime'
import { localize } from './index'

export type { JSX } from 'react/jsx-runtime'
export const Fragment = React.Fragment

type Factory = (type: unknown, props: unknown, key?: unknown) => unknown

export const jsx = ((type, props, key) =>
  (React.jsx as Factory)(type, localize(type, props as never), key)) as typeof React.jsx

export const jsxs = ((type, props, key) =>
  (React.jsxs as Factory)(type, localize(type, props as never), key)) as typeof React.jsxs
