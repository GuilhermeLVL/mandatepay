// Prototype plumbing shared by the three directions: screen switching and small reveals.
// Nothing here talks to a server; every number on the page is a fixed example.
function go(id) {
  const screens = [...document.querySelectorAll('[data-screen]')]
  if (!screens.some((s) => s.dataset.screen === id)) id = screens[0].dataset.screen
  for (const s of screens) s.hidden = s.dataset.screen !== id
  const area = id.split('-')[0]
  for (const n of document.querySelectorAll('[data-nav]')) n.classList.toggle('on', n.dataset.nav === area)
  history.replaceState(null, '', '#' + id)
  window.scrollTo(0, 0)
}

document.addEventListener('click', (e) => {
  const link = e.target.closest('[data-go]')
  if (link) {
    e.preventDefault()
    go(link.dataset.go)
    return
  }
  const reveal = e.target.closest('[data-show]')
  if (reveal) {
    e.preventDefault()
    for (const el of document.querySelectorAll(reveal.dataset.hide || '_')) el.hidden = true
    for (const el of document.querySelectorAll(reveal.dataset.show)) el.hidden = false
  }
})

window.addEventListener('DOMContentLoaded', () => {
  if (window.lucide) lucide.createIcons()
  go(location.hash.slice(1))
})
