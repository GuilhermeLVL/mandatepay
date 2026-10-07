import { createContext, useContext } from 'react'

/** Where an approved request ends up: nowhere (simulated) or the PayPal Sandbox. */
export type World = 'simulated' | 'sandbox'

export const WorldContext = createContext<World>('simulated')

export const useWorld = () => useContext(WorldContext)
