// Development counterpart of jsx-runtime.ts.
import * as React from 'react/jsx-dev-runtime'
import { localize } from './index'

export type { JSX } from 'react/jsx-runtime'
export const Fragment = React.Fragment

type DevFactory = (type: unknown, props: unknown, ...rest: unknown[]) => unknown

export const jsxDEV = ((type: unknown, props: unknown, ...rest: unknown[]) =>
  (React.jsxDEV as DevFactory)(type, localize(type, props as never), ...rest)) as typeof React.jsxDEV
