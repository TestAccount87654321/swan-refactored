import { formatDateTime } from '../../lib/bom'
import SectionCard from './SectionCard'

/** Created/modified audit summary, shared by item detail and job sheet. */
export default function AuditCard({
  createdBy,
  createdOn,
  modifiedBy,
  modifiedOn,
  testId,
  className = '',
}: {
  createdBy: string
  createdOn: string
  modifiedBy: string
  modifiedOn: string
  testId?: string
  className?: string
}) {
  const rows: Array<[string, string]> = [
    ['Created by', createdBy],
    ['Created on', formatDateTime(createdOn)],
    ['Modified by', modifiedBy],
    ['Modified on', formatDateTime(modifiedOn)],
  ]
  return (
    <SectionCard testId={testId} className={`p-4 ${className}`}>
      <h3 className="text-base font-bold">Audit</h3>
      <dl className="mt-2 grid grid-cols-1 gap-x-8 gap-y-1 text-sm sm:grid-cols-2">
        {rows.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-2">
            <dt style={{ color: 'var(--dim)' }}>{label}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </SectionCard>
  )
}
