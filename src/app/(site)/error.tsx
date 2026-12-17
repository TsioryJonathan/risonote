'use client'

import { t } from '../../i18n.ts'

export default function ErrorPage({ reset }: { reset(): void }) {
  return (
    <div className="message">
      <h1>{t.errors.crashTitle}</h1>
      <p>{t.errors.crash}</p>
      <div className="acts">
        <button type="button" className="btn" onClick={reset}>{t.retry}</button>
        {/* A full load, because the app itself may be in a bad state. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a className="btn alt" href="/">{t.backHome}</a>
      </div>
    </div>
  )
}
