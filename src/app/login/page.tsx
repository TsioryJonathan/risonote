import type { Metadata } from 'next'
import { t } from '../../i18n.ts'
import { Logo } from '../../components/Logo.tsx'
import { LoginForm } from './LoginForm.tsx'

export const metadata: Metadata = { title: t.login.title }

export default function LoginPage() {
  return (
    <main className="login">
      <Logo />
      <h1>{t.siteName}</h1>
      <LoginForm />
    </main>
  )
}
