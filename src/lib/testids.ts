/** Slug for data-testid values: "Dark green in drum" -> "dark-green-in-drum".
 * Item names are human-readable in the app, so the test id stays readable
 * too — an element can be pointed at by name when giving feedback. */
export function slug(value: string): string {
  return (
    value
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'item'
  )
}
