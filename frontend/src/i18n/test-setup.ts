// Tests switch language and read the result at once, so the Portuguese phrase table is in
// place before any of them runs.
import { ready, setLang } from './index'

setLang('pt-BR')
await ready()
setLang('en')
