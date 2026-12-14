import { useEffect, useState } from 'react'

/**
 * Print-only header: the date and time, shown at the top of a printed
 * page. It refreshes every minute so the time is close to the moment
 * of printing, even if the page has been open a while.
 */
export function PrintHeader() {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 60_000)
    return () => window.clearInterval(id)
  }, [])
  const text = now.toLocaleString(undefined, {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
  return (
    <div
      className="print-only text-sm"
      data-testid="print-date-time-header"
    >
      {text}
    </div>
  )
}

