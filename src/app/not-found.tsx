import Link from 'next/link'
import { t } from '../i18n.ts'

export default function NotFound() {
  return (
    <main className="login">
      <h1>{t.errors.notFoundTitle}</h1>
      <p>{t.errors.unknownAddress}</p>
      <div className="acts"><Link className="btn" href="/">{t.backHome}</Link></div>
    </main>
  )
}
