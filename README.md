# Swan BOM — standalone deployment

A bill-of-materials manager for a company: raw materials, semi-finished
goods and finished goods, linked by formulas with automatic cost roll-up,
where-used, audit and CSV/JSON backup. Desktop-first web app,
built with Vite + React + TypeScript + Tailwind.

**Backend: Supabase only** (Postgres + Auth). The browser talks to Supabase
directly with the JS client; Row Level Security allows only signed-in staff
to read or write anything. There is no custom server code.

## Run locally

```bash
npm install
cp .env.example .env   # then fill in your Supabase URL and anon key
npm run dev            # http://localhost:5173
```

## Environment variables

| Variable | Where to get it |
| --- | --- |
| `VITE_SUPABASE_URL` | Supabase dashboard → Project Settings → API → Project URL |
| `VITE_SUPABASE_ANON_KEY` | Same page → Project API keys → `anon` `public` key |

Both are public, client-side values (the anon key is safe to ship in the
browser because RLS enforces access). Never use the `service_role` key in
this app.

If the variables are missing, the app shows a setup notice instead of the
sign-in form.

## Supabase setup (one time)

1. Create a free project at https://supabase.com (the free tier is enough
   for this app).
2. Apply the migration — either with the Supabase CLI:
   ```bash
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   or paste `supabase/migrations/0001_init.sql` into the Supabase dashboard
   SQL editor and run it. It creates the `items` and `bom_lines` tables
   and enables Row Level Security (authenticated users only, anonymous
   gets nothing).
   Production data starts **empty** — no seed rows are inserted.
3. In the Supabase dashboard → Authentication → Sign-In Providers, make
   sure **Email** is enabled.
4. Create the 10 staff accounts in Authentication → Users → Add user
   (email + password, with "Auto Confirm User" checked so they can sign in
   immediately). Staff sign in with email and password; the app shows the
   signed-in email and stamps it on creates/updates for audit.

## Deploy to Vercel

1. Push this folder to a Git repository (GitHub / GitLab / Bitbucket).
2. In Vercel, **Add New → Project**, import the repository. Vercel detects
   Vite automatically; the build command is `npm run build` and the output
   directory is `dist`.
3. In the project → Settings → Environment Variables, add
   `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` (Production).
4. Deploy. Every push to the main branch redeploys automatically.

No other environment variables are needed.

## Features (as built)

- Three item types with auto SKUs (raw `SKU001+`, semi `SKU101+`,
  finished_goods `SKU201+`, kept internally and never displayed); the unit
  is always kg, with no unit input in the form. Each type has its own
  category dropdown: raw A/R/S/P, semi WC/WV/D/HC/HD/HB, finished goods
  AGO/WBW/AQT/DS/BP/DP. The category is required when creating an item
  (the form shows "Category *" and saving without one shows the
  "Category is required." pop-up); editing an existing item keeps its
  category as-is, so an item created before this rule may still have
  none. In the form the Category field sits right after Code, before
  Description. Codes are capital letters and
  numbers only and must be unique: creating a material with a code
  that already exists shows a pop-up ("Unable to create <code>
  because this code already exists.") with an OK button, instead of
  an inline error — the pop-up is checked first, so it shows even
  when the job sheet is not filled in yet. An inline error clears
  once the user starts fixing the form, so it never lingers after
  the problem is fixed.
- Every validation on save is a pop-up ("Cannot save" with an OK
  button), in the create/edit form and in the Job Sheet tab — never
  an inline error. A job sheet line with no component selected says
  "Component cannot be empty."
- Formulas: semi-finished goods and finished goods need one or more
  raw materials and/or semi-finished goods. Costs roll up through
  nested formulas; circular formulas and deleting an in-use item are
  blocked. A formula is set by the job sheet (see
  below) — the create/edit form has no formula section any more, and
  on an item's detail page the formula is a read-only table (Component
  | Weight (kg) | Composition % | Unit cost | Standard cost), where
  Composition % is the line's weight over the formula's total weight
  and Standard cost is the component's unit cost × its composition
  (its share of the total weight) — the cost that component adds to
  one kg of the product, not cost × weight, which would give the cost
  of the whole batch. A Total row at the foot shows the total weight,
  100% composition and the total Standard cost, which is the formula
  cost per kg. All costs in the app are per kg: the rolled cost, the
  formula cost and the additional-cost breakdown are all per kg, so
  the stock value is stock (kg) × unit cost. The job sheet is the one
  place to change a formula, so the two cannot drift apart. Below the
  table the Production cost, Packaging cost and Adjustment lines (shown
  only when non-zero) sit together with no dividers between them,
  followed by the Total cost. A formula row is
  clickable — hovering it highlights the whole line, and clicking (or
  Enter on it) opens that component's detail. A "View job sheet"
  button with a clipboard icon beside the Formula heading
  (semi-finished and finished goods only) jumps to the Job Sheet tab
  with that item already selected;
  opening the tab from its tile shows a blank picker instead. An
  "Edit costing" button beside it opens the additional-cost inputs
  (Production cost, Packaging cost, Adjustment %) with Save and
  Cancel, in the detail view — costing is edited only here, never in
  the create/edit form, which has no Additional cost section (creating
  starts at zero; editing keeps the item's current costing). Both
  buttons depend on there being a formula: when the formula (and job
  sheet) is empty the job sheet button reads "Create job sheet"
  instead of "View job sheet", and the Edit costing button is hidden
  altogether — costing only applies to a formula. The
  create/edit form's job sheet box shows the same totals while the
  formula is being entered: the total weight (kg) above the total cost
  per kg. The Code field is checked when the user leaves it, not only
  on save: leaving the field checks the code, but only when it changed
  since it was last verified — an unchanged code is already verified
  (in edit mode the item's own code starts out verified). A unique
  code is marked with a green "✓ Verified" beside the Code label; a
  code another item already uses shows an inline error under the
  field. The save-time duplicate pop-up stays as a backstop.
- Finished good rows show the rolled total cost per kg. The form shows
  the cost breakdown (formula cost plus production cost, packaging cost
  and adjustment %) below the Job Sheet box. On an item's detail page
  the "Components used" tile scrolls down to the Formula section and
  the "Used in" tile scrolls to the Where used section (click, or
  Enter/Space when focused); the other tiles (Category, Unit cost,
  Total cost) are not clickable. The detail page's stock reads
  "Stock on hand: [input] kg" — the amount appears once, inside the
  input (the label carries no amount); "Update stock" sets the stock
  to exactly what is in the input (it does not add to it), and Enter
  does the same. The "View job sheet" button uses the tab's own
  colour, like the other detail-page buttons — the job sheet's own
  buttons stay blue.
- List rows show the category as a filled badge in the tab's colour
  right before the code, then the code with its description beside it
  (smaller, in the tab's colour). Every badge is the same fixed size
  (40px wide, 24px high — enough for the longest 3-character code)
  with its text centred, and there is no badge when no category is
  set. On
  the detail page the description sits next to the type on the same
  line, separated by " | " — the type in dim, the description in the
  tab's colour, matching the list. (The category is shown only in its
  tile, not in that line.) All rows in a tab sit in one shared
  bordered box, divided by thin borders between rows, instead of each
  row having its own box.
- Clickable summary tiles (raw materials, semi-finished goods, finished
  goods, Stock Take — the Stock Take tile has no count, so it shows a
  package icon in the number's place), full-width search, desktop-only
  sorting on the three main lists (Code, Cost, Category — items with no
  category sort first), where-used view, audit (created/modified by and
  on) shown only in the item detail view, and bulk cost editing on the
  Raw materials list: costs are read-only by default, and an "Edit"
  button at the right end of the sort row enters bulk edit mode,
  turning the costs into editable fields and the button itself into
  "Save"; Save ("Save N costs", or "Save" when nothing changed)
  writes every changed row in one go and exits the mode, and Cancel
  beside it discards the edits and exits the mode (a bad value blocks
  the whole save and nothing is written).
  Semi-finished and finished goods show their computed cost, never an
  editable field. In the item detail's Formula section, a component
  whose unit cost is 0 (no cost entered yet, so the formula cost is
  incomplete) shows its Unit cost and its Standard cost in red.
  A Backup & data button in the
  header (beside the signed-in user — a user icon sits next to their
  name — and Sign out), in dusty blue so it is distinct from the dusty
  purple Stock Take tile (it used to be violet, too close to the Stock
  Take purple), with JSON backup (items, formulas and job
  sheets — the backup used to omit job sheets, so a restore would have
  wiped them; that was fixed), CSV
  export/import and guarded restore. Errors anywhere in the app
  (sign-in, load, save, import) are shown in a shared ErrorBox: a
  red-tinted box with an error icon on top and the message below
  it. There is no SKU: the code is the only identifier an item
  has, so the items CSV has no sku column and the formulas CSV
  identifies items by parent_code and component_code (the older
  parent_sku / component_sku column names are still accepted, read
  as codes). The items CSV import matches
  columns by header name, so their order does not matter, and it
  creates a category it meets that does not exist yet (1–3 capital
  letters or numbers). The type column is
  required on every row and is never inferred from the category,
  because the same code can belong to more than one type (e.g. MC
  is both raw and finished goods); it accepts the friendly
  spellings FG / finished goods, SF / semi-finished and RM / raw
  material. Only code and type are required — description,
  production_cost, packaging_cost, adjustment_pct and stock_qty
  may be left out entirely (they default to blank or 0). A row whose code already exists updates
  that item with the file's values (only the columns the file has
  — the rest is left alone); a new code is inserted. Picking a
  file opens a review pop-up first — what will be added, what
  will be updated, and what cannot be inserted and why — and
  nothing is written until it is confirmed there. Backup & data is admin-only: the
  staff directory holds a role (admin or staff, default staff) and
  only admins see the button or the tab — anyone else gets "Only
  admins can access Backup & data." Tan and Yong are both admin. Staff
  sign-in is limited to office hours, 9am–6pm Singapore time
  (UTC+8, no daylight saving): outside those hours a staff member
  who tries to sign in is signed straight back out with "Staff
  sign-in is only available during office hours (9am–6pm, Singapore
  time)." Admins can sign in any time, and anyone whose role cannot
  be confirmed is treated as staff. Weekends are blocked too: staff
  may only sign in and use the app on weekdays, 9am–6pm Singapore
  time — a Saturday or Sunday sign-in is refused the same way, and
  the app lock covers weekends as well. The app itself also locks
  for staff outside those hours, even if they signed in while it was
  still office hours: a lock screen replaces the app, checked once a
  minute, and it unlocks by itself when office hours resume (the
  session stays alive, so there is nothing to sign back into). The
  lock waits for the role lookup to finish, so an admin is never
  locked out by the brief moment before their role is confirmed.
  The data reload and the role lookup watch the signed-in user's id
  and email, not the whole session object: a token refresh creates a
  new session object for the same user, and re-loading all items and
  re-checking the role on every refresh would hammer the API for
  nothing — on a machine where the refresh loops, that storm can get
  the session logged out. The lock itself is untouched: it is a
  separate 60-second clock check, so it still locks staff at 6pm
  and on weekends, and unlocks at 9am on weekdays.
  The main search bar clears two
  ways: a × button at its right end (shown while there is text, and
  it keeps the focus in the search box) and the Escape key while the
  search box is focused.
- Job Sheet: every semi-finished or finished good has exactly one job
  sheet, reached from its detail page ("View job sheet") — it is no
  longer a tile. The job sheet sets the formula — its lines, flattened
  across the steps (the same component in two steps adds up), become
  the item's formula, so costs roll up from them. Saving a job sheet
  in the Job Sheet tab also writes the formula; deleting a step does
  too. After either, the app quietly re-fetches items and formulas
  (no loading flash, the tab stays put), so the item detail shows
  the new formula straight away. Two fields at the top pick it — a
  "Select type" dropdown
  (Semi-finished or Finished goods), then a searchable "Select
  semi-finished" or "Select finished goods" picker: type to filter the
  list, then select the item. A saved job sheet is shown read-only
  as one table for the whole sheet (Component, Weight (kg) and
  Remarks), with a thicker dark-blue top border (the job-sheet
  border blue, `--job-text`) marking the break between steps (no
  step header row) and a gap before the divider only — the last
  line of a step gets 24px of bottom padding, while the next
  step's first line keeps the usual tight spacing, so the divider
  sits right above it. The tables use a fixed column split, so the
  gaps are even and Remarks fills the room up to the Remove button
  without forcing the table wider than its box: the read-only table
  is Component 25%, Weight 96px, Remarks the rest; the edit table
  is Component 28%, Weight 96px, Remarks the rest, Remove 96px
  (wide enough for the button — a narrower Actions column pushed it
  out of the box). Plus an audit section below it
  (created/modified by and on, in two columns with a wide gap
  between them) and an "Edit job sheet" button; a
  material with no saved job sheet yet opens straight in edit mode,
  and the first step is created for it straight away — there is no
  need to press "Add new step" to start. (It runs once per item
  picked; deleting all the steps afterwards does not bring a new one
  back, and a step created but never filled does not count as a saved
  sheet.) Each read-only row is clickable (click, or Enter/Space when
  focused) and opens that component's detail, like a formula-table
  row does — hovering a row highlights it.
  Below the picker row the read-only sheet shows its Total weight,
  with three buttons at the end of the row in this order — Print
  (printer icon), Calculator (calculator icon), Edit job sheet
  (pencil icon). In calculator mode the total becomes an input, and
  each line's weight scales by its share of the original total. It is
  a viewing tool only — the scaled weights are never saved, and the
  sheet prints with them. The audit section below the sheet is hidden
  while in calculator mode, and never prints. In calculator mode the
  Calculator button reads "Exit calculator mode": clicking it leaves
  calculator mode and the weights go back to the originals. There is
  no separate Reset button. The Print button prints
  the sheet — and the item detail has its own Print button beside
  "Edit details". Printing shows only the content: the header, tiles,
  pickers and buttons are hidden, and colours are forced dark-on-
  white so the printout is readable in either theme. The browser's
  print header and footer are off too (the page has no margin, so no
  URL, date or title prints), with the margin put back on the body
  so the content keeps a border from the paper edge — and the app
  prints its own date and time header at the top of the page instead
  (refreshed every minute, so it is close to the moment of printing).
  In edit mode,
  "Add new step" — at the very bottom, on the same line as Save —
  adds a step box with a table of Component, Weight (kg) and Remarks.
  Each line picks a component from a searchable picker (type to
  filter, click to select, × to clear; raw materials and
  semi-finished goods grouped) — a semi-finished good offers raw
  materials and other semi-finished goods, and a component that
  would create a cycle is never offered — and a weight up to
  3 decimal places (zero is allowed — the line stays in the sheet
  and adds nothing to the formula), plus an optional
  Remarks note (not mandatory, and not part of the formula). The
  search icon in the picker shows only until a component is selected,
  then it goes away. Lines are added with "Add component"; add as
  many as needed per step. The step tables show every line fully —
  no horizontal scrolling; the columns shrink to fit instead, so the
  Component, Weight, Remarks and Remove of each line are always
  visible.
  Cancel and Save are always at the very bottom in edit mode (Create
  new step on the left, Cancel and Save on the right): Save is greyed
  out until a line is changed, then it saves every changed step at
  once; nothing is saved when any line is wrong. Cancel discards the
  unsaved edits. Saving returns to the read-only
  view; Cancel returns there too (or stays in edit mode when nothing
  is saved yet). The create/edit form has the same Job Sheet box at
  the bottom, in its own separate bordered box with a blue background
  (the job colour, `--job-bg`) and a blue border (with Save and Cancel
  below it): creating a semi-finished or finished good requires
  filling in its job sheet, and editing one loads its saved sheet —
  an older item with a formula but no saved job sheet yet starts from
  one step holding its formula lines, so its composition is not lost.
  The box's heading is just "Job Sheet *" (no description under it).
  In create mode Step 1 is already there, so "Add new step" adds
  Step 2 and onwards. In the form, "Add new step" sits inside the
  Job Sheet box, at the bottom on the same row as the Total cost —
  not on the Save/Cancel line.
- Stock Take (the fourth tile, dusty purple — green was too close to
  the finished-goods teal, and fuchsia too close to the raw rose): a
  table of every semi-finished
  and finished good (semi-finished first, then finished, each by
  code) with its type shown as SF/FG (no description column) and its
  unit cost (rolled cost per kg) and an input for the
  latest stock amount, plus a search box (code, category, or SF/FG)
  and sortable column headers (Type, Category, Code, Unit cost, Stock,
  Total cost — click to sort, click again to reverse; the grand total
  follows the visible rows). Lines whose total cost is 0 (no stock, or
  no unit cost) stay on screen but are left out of the printout.
  Every sortable header always shows an arrow, so the table
  reads as sortable: the column being sorted shows its direction
  (▲/▼), the rest show a dimmed up-down arrow (↕), and hovering a
  header shows a "Click to sort" hint. The input shows the existing stock; Save simply
  updates the database (the Save button is greyed out until an amount
  changes, but the inputs stay editable — Save never makes them
  read-only) and every amount must be zero or more. Reset sets every
  amount to 0 and saves it — a pop-up
  warns first, because it cannot be undone. At the top, an audit says
  when the table was last saved or last reset, and by whom (both are
  kept in a single-row stock_take_audit table, migration 0013). Every
  save (and reset) also snapshots the full stock take for the current
  month into stock_take_monthly (migrations 0019–0020), so each month
  keeps only its last input — a later save in the same month
  overwrites the earlier one. The snapshot stores the stock amount
  and the unit cost at save time, plus the item's code, type and
  category, so a past month reads from its own rows even if the item
  is later renamed or deleted. A month picker above the table lists
  the current month and every month with a snapshot; picking a past
  month shows that month read-only (with who saved it and when, and
  Print — zero-cost lines are left out of the printout there too),
  while the current month stays the live, editable stock take.
  "Calculate
  stock cost" also saves the table to the database first, then switches
  to read-only mode: the inputs become plain text and the Total cost
  column shows stock x unit cost for each row, with a grand "Total stock
  cost" at the bottom — so the read-only view (and any printout) always
  shows saved amounts. (One click is enough: the save refreshes the
  data quietly, without unmounting the tab — a full refresh would
  remount it and lose the read-only switch, so the first click would
  only save. That was the bug found in the 20:04 verification and
  fixed by using the quiet refresh.) The Print button is only in
  read-only mode. Edit
  (or Reset, which also zeroes everything) exits read-only mode. The
  printed stock take carries the app's own date and time header at the
  top.
- Light/dark theme follows the device system setting automatically; all
  text/background pairings meet WCAG AA (4.5:1) in both themes.
- Spacing is kept tight: cards use p-3 (sm:p-4), list rows px-3 py-2
  inside their shared box, table cells py-1.5, and section gaps
  mt-3/gap-3, so more of the list and the sheet fits on screen.
- Every button has a hover effect: action buttons (filled, outline,
  header, sort pills, tiles, dialog buttons) fade to 80% opacity on
  hover, and clickable rows (list rows, formula rows, where-used rows)
  highlight with the muted surface colour. Dropdown options already
  faded to 80% on hover.

## Test ids

Every button, input, select and major section carries a `data-testid`
attribute (e.g. `tile-raw-materials`, `form-job-weight-1-2`,
`job-save-button`) so an element can be pointed at by name when giving
feedback. Repeated rows use the item name slugified ("Dark green in
drum" → `dark-green-in-drum`) or the step/line number (`job-step-1`,
`job-weight-1-2`). The job-sheet step boxes are shared between the
Job Sheet tab (`job-*` test ids) and the create/edit form (`form-job-*`
test ids). The slug helper lives in `src/lib/testids.ts`.

## Code structure

- `src/components/ui/` — reusable UI primitives (theme, buttons, icons,
  dialogs, SectionCard, CalculatorBanner, NumberField, SearchField,
  EmptyState, AuditCard). Import from `./ui` / `../components/ui`.
- `src/components/` — feature components (ItemDetail, JobSheet,
  StockTake, ItemForm, ItemList, DataView, Tiles, AuthScreen).
- `src/hooks/` — shared hooks/logic (`useSort`).
- `src/lib/db/` — data access by domain (items, formula, jobSheets,
  stockTake, staff, importExport); `src/lib/db.ts` is a barrel so
  existing imports keep working.
- `src/lib/` — pure logic: `bom.ts` (cost roll-up), `preview.ts`
  (calculator preview), `selectors.ts`, `validation.ts`, `time.ts`,
  `csv.ts`, `messages.ts` (all user-facing messages), `types.ts`.

Refactor rule: behaviour and `data-testid`s stay identical; each batch
must pass `npm run build` and be deployable on its own.
