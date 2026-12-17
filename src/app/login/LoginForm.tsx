'use client'

import { useActionState } from 'react'
import { t } from '../../i18n.ts'
import { login } from './actions.ts'

export function LoginForm() {
  const [state, action, pending] = useActionState(login, { error: null })
  return (
    <form action={action} className="login-form">
      <label htmlFor="password">{t.login.password}</label>
      <input
        id="password"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        autoFocus
        aria-describedby={state.error ? 'login-error' : undefined}
      />
      <p id="login-error" className="error" role="alert">{state.error}</p>
      <button className="btn" disabled={pending}>{pending ? t.login.checking : t.login.enter}</button>
    </form>
  )
}
