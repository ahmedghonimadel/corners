import { Icon } from '@/components/ui/Icon'
import { SmartLink } from './SmartLink'

export type SectionHeaderProps = {
  title?: string
  subheading?: string
  viewAllText?: string
  viewAllUrl?: string
}

export function SectionHeader({
  title,
  subheading,
  viewAllText,
  viewAllUrl,
}: SectionHeaderProps) {
  if (!title && !subheading && !viewAllUrl) return null

  return (
    <div className="section-header">
      <div className="prose">
        {subheading ? <p className="bold text-sm">{subheading}</p> : null}
        {title ? <h2 className="h2">{title}</h2> : null}
      </div>

      {viewAllUrl && viewAllText ? (
        <SmartLink
          to={viewAllUrl}
          className="group inline-flex items-center gap-2.5 text-sm font-bold"
        >
          <span className="reversed-link">{viewAllText}</span>
          <span className="circle-chevron" aria-hidden="true">
            <Icon name="chevron-right-small" size={6} flipRtl />
          </span>
        </SmartLink>
      ) : null}
    </div>
  )
}
