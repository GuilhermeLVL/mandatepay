import { Toaster as Sonner } from 'sonner'

/** Where the short messages appear: under the thumb on a phone, out of the way on a desk. */
export function Toaster() {
  return (
    <Sonner
      position="bottom-center"
      closeButton
      offset={{ bottom: 'calc(1rem + env(safe-area-inset-bottom))' }}
      mobileOffset={{ bottom: 'calc(5rem + env(safe-area-inset-bottom))' }}
      toastOptions={{
        classNames: {
          toast: 'font-sans rounded-md border border-line bg-sheet text-ink shadow-overlay',
          description: 'text-muted',
          actionButton: 'font-bold',
        },
      }}
    />
  )
}
