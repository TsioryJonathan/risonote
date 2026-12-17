import { t } from '../i18n.ts'

export function ContentError({ reason }: { reason: 'config' | 'unavailable' }) {
  return (
    <div className="message">
      <h1>{t.errors.contentTitle}</h1>
      <p>
        {reason === 'config'
          ? t.errors.config
          : t.errors.unavailable}
      </p>
      <div className="acts"><a className="btn" href="">{t.retry}</a></div>
    </div>
  )
}
