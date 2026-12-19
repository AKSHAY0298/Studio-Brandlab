import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { signInWithEmailAndPassword } from 'firebase/auth'
import { doc, getDoc } from 'firebase/firestore'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Zap } from 'lucide-react'
import { auth, db } from '@/lib/firebase'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'

const schema = z.object({
  email: z.string().email('Invalid email'),
  password: z.string().min(1, 'Password is required'),
})

type FormValues = z.infer<typeof schema>

export default function LoginPage() {
  const { user, isAdmin, loading } = useAdminAuth()
  const [serverError, setServerError] = useState<string | null>(null)

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({ resolver: zodResolver(schema) })

  if (!loading && user && isAdmin) return <Navigate to="/" replace />

  const onSubmit = async ({ email, password }: FormValues) => {
    setServerError(null)
    try {
      const cred = await signInWithEmailAndPassword(auth, email, password)
      const adminDoc = await getDoc(doc(db, 'adminpanel', cred.user.uid))
      if (!adminDoc.exists()) {
        await auth.signOut()
        setServerError('You are not authorized to access this panel.')
        return
      }
      // onAuthStateChanged in useAdminAuthProvider will pick up the new state
    } catch (e) {
      const msg = (e as Error).message
      if (msg.includes('invalid-credential') || msg.includes('wrong-password') || msg.includes('user-not-found')) {
        setServerError('Invalid email or password.')
      } else {
        setServerError(msg)
      }
    }
  }

  return (
    <div className="min-h-screen bg-bgDark flex items-center justify-center p-4">
      <div className="w-full max-w-sm space-y-8">
        {/* Logo */}
        <div className="text-center space-y-3">
          <div className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-primary shadow-glow">
            <Zap className="h-7 w-7 text-white" />
          </div>
          <div>
            <h1 className="text-2xl font-bold text-textPrimary">BrandStudio</h1>
            <p className="text-sm text-textSecondary mt-1">Admin Panel</p>
          </div>
        </div>

        {/* Card */}
        <div className="rounded-2xl border border-surfaceDark2 bg-surfaceDark p-6 space-y-5 shadow-card">
          <h2 className="text-lg font-semibold text-textPrimary">Sign in</h2>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="admin@brand.studio" autoComplete="email" {...register('email')} />
              {errors.email && <p className="text-xs text-danger">{errors.email.message}</p>}
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" autoComplete="current-password" {...register('password')} />
              {errors.password && <p className="text-xs text-danger">{errors.password.message}</p>}
            </div>

            {serverError && (
              <div className="rounded-xl bg-danger/10 border border-danger/20 px-3 py-2 text-sm text-danger">
                {serverError}
              </div>
            )}

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? 'Signing in…' : 'Sign in'}
            </Button>
          </form>
        </div>

        <p className="text-center text-xs text-textSecondary">
          Access restricted to registered admins only.
        </p>
      </div>
    </div>
  )
}
