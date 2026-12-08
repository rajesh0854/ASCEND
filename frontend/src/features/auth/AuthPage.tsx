import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Brain, Mic, Sparkles, Target } from 'lucide-react'
import { motion } from 'motion/react'
import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router'
import { toast } from 'sonner'
import { Logo } from '@/components/app/Logo'
import { Button } from '@/components/ui/button'
import { Field, Input } from '@/components/ui/input'
import { api } from '@/lib/api'
import type { User } from '@/lib/types'

const FEATURES = [
  { icon: Brain, title: 'Learn the hard parts simply', text: 'AI lessons and a tutor for ML, GenAI, MLOps, Python and system design.' },
  { icon: Mic, title: 'Realistic mock interviews', text: 'Camera on, answer out loud, local speech recognition, FAANG-bar grading.' },
  { icon: Target, title: '1,159 real questions', text: 'Extracted from real interviews — not generic lists.' },
  { icon: Sparkles, title: 'A coach that knows your gaps', text: 'Every result updates your study plan.' },
]

export default function AuthPage({ mode }: { mode: 'login' | 'signup' }) {
  const nav = useNavigate()
  const loc = useLocation()
  const qc = useQueryClient()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [code, setCode] = useState('')
  const [needCode, setNeedCode] = useState(false)

  const submit = async (e: React.FormEvent) => {
    e.preventDefault()
    setBusy(true)
    try {
      const u = await api.post<User>(mode === 'login' ? '/api/auth/login' : '/api/auth/signup', mode === 'login' ? { login: email, password } : { email, password, name, code })
      qc.setQueryData(['me'], u)
      const from = (loc.state as { from?: string } | null)?.from
      nav(from || '/', { replace: true })
    } catch (err) {
      if (mode === 'signup' && (err as { status?: number }).status === 403) setNeedCode(true)
      toast.error((err as Error).message)
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="relative grid min-h-dvh lg:grid-cols-[1.1fr_1fr]">
      <div className="app-glow pointer-events-none fixed inset-0 -z-10" />
      <div className="relative hidden overflow-hidden border-r border-line bg-surface/40 p-12 lg:flex lg:flex-col">
        <div className="grid-dots pointer-events-none absolute inset-0 opacity-40 [mask-image:radial-gradient(ellipse_at_top_left,black,transparent_70%)]" />
        <Logo className="relative" />
        <div className="relative my-auto max-w-lg">
          <motion.h1 initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="text-4xl font-semibold leading-[1.1] tracking-tight xl:text-5xl">
            Walk into your interview <span className="text-gradient">already prepared.</span>
          </motion.h1>
          <p className="mt-4 text-[15px] text-fg-muted">Your personal studio for AI, ML and GenAI engineering interviews.</p>
          <div className="mt-10 grid gap-4">
            {FEATURES.map((f, i) => (
              <motion.div key={f.title} initial={{ opacity: 0, x: -10 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 + i * 0.07 }} className="flex gap-4 rounded-2xl border border-line bg-surface/70 p-4 backdrop-blur">
                <div className="grid size-10 shrink-0 place-items-center rounded-xl bg-brand/10 text-brand dark:text-violet-300"><f.icon className="size-5" /></div>
                <div>
                  <div className="text-sm font-semibold">{f.title}</div>
                  <div className="mt-0.5 text-[13px] text-fg-muted">{f.text}</div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex items-center justify-center p-6">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="w-full max-w-sm">
          <Logo className="mb-10 lg:hidden" />
          <h2 className="text-2xl font-semibold tracking-tight">{mode === 'login' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="mt-1.5 text-sm text-fg-muted">{mode === 'login' ? 'Sign in to continue your preparation.' : 'Just an email, a username and a password.'}</p>
          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === 'signup' && needCode && (
              <Field label="Invite code" hint="Ask whoever runs this app for the code."><Input required value={code} onChange={(e) => setCode(e.target.value)} /></Field>
            )}
            {mode === 'login'
              ? <Field label="Email or username"><Input required autoFocus value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com or your username" autoComplete="username" autoCapitalize="none" spellCheck={false} /></Field>
              : <Field label="Email"><Input type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" autoComplete="email" /></Field>}
            {mode === 'signup' && (
              <Field label="Username"><Input required value={name} onChange={(e) => setName(e.target.value)} placeholder="You can sign in with this too" autoComplete="username" maxLength={120} pattern="[^@]+" title="Usernames can't contain @" /></Field>
            )}
            <Field label="Password" hint={mode === 'signup' ? 'At least 4 characters.' : undefined}>
              <Input type="password" required minLength={mode === 'signup' ? 4 : 1} value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} />
            </Field>
            <Button type="submit" variant="primary" size="lg" className="w-full" loading={busy}>
              {mode === 'login' ? 'Sign in' : 'Create account'}<ArrowRight />
            </Button>
          </form>
          <p className="mt-6 text-center text-sm text-fg-muted">
            {mode === 'login' ? <>New here? <Link to="/signup" className="font-medium text-fg hover:underline">Create an account</Link></> : <>Already have an account? <Link to="/login" className="font-medium text-fg hover:underline">Sign in</Link></>}
          </p>
        </motion.div>
      </div>
    </div>
  )
}
