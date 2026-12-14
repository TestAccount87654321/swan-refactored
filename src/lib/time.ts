export function currentMonthSG(date = new Date()): string {
  const sg = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  const y = sg.getUTCFullYear()
  const m = String(sg.getUTCMonth() + 1).padStart(2, '0')
  return `${y}-${m}`
}

// '2026-12' -> 'December 2026', for the month picker.
export function monthLabel(month: string): string {
  const [y, m] = month.split('-')
  const d = new Date(Date.UTC(Number(y), Number(m) - 1, 1))
  return d.toLocaleDateString('en-SG', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  })
}


export function isOfficeHours(date = new Date()): boolean {
  const sg = new Date(date.getTime() + 8 * 60 * 60 * 1000)
  const sgHour = sg.getUTCHours()
  const sgDay = sg.getUTCDay() // 0 = Sunday, 6 = Saturday
  const isWeekday = sgDay >= 1 && sgDay <= 5
  return isWeekday && sgHour >= 9 && sgHour < 18
}

