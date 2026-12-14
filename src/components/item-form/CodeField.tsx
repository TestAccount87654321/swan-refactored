import { MESSAGES } from '../../lib/messages'

/** Code field: capitals/numbers only, verified + duplicate states. */
export default function CodeField({
  name,
  onNameChange,
  onBlur,
  isVerified,
  duplicateCode,
}: {
  name: string
  onNameChange: (name: string) => void
  onBlur: () => void
  isVerified: boolean
  duplicateCode: string | null
}) {
  return (
    <label className="flex flex-col gap-1 text-sm font-medium">
      <span className="flex items-center gap-2">
        Code *
        {isVerified && (
          <span
            className="text-xs font-normal"
            style={{ color: 'var(--ok)' }}
            data-testid="form-code-verified"
          >
            {MESSAGES.verified}
          </span>
        )}
      </span>
      <input
        value={name}
        onChange={(e) =>
          onNameChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
        }
        onBlur={onBlur}
        placeholder="Item code"
        data-testid="form-code"
      />
      {duplicateCode !== null && name.trim().toUpperCase() === duplicateCode && (
        <span
          className="text-xs font-normal"
          style={{ color: 'var(--danger)' }}
          data-testid="form-code-duplicate"
        >
          {MESSAGES.codeAlreadyInUse(duplicateCode)}
        </span>
      )}
    </label>
  )
}
