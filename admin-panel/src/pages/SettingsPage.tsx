import { useEffect, useState } from 'react'
import { LogOut, User, Shield, Sliders } from 'lucide-react'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { useGlobalSettings, useUpdateGlobalSettings } from '@/hooks/useGlobalSettings'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'

export default function SettingsPage() {
  const { user, signOut } = useAdminAuth()
  const { data: settings } = useGlobalSettings()
  const updateMut = useUpdateGlobalSettings()

  const [welcomeBonus, setWelcomeBonus] = useState<string>('')

  useEffect(() => {
    if (settings) setWelcomeBonus(String(settings.welcomeBonusCredits))
  }, [settings])

  const handleSaveBonus = async () => {
    const n = Number(welcomeBonus)
    if (!Number.isFinite(n) || n < 0) return
    await updateMut.mutateAsync({ welcomeBonusCredits: Math.floor(n) })
  }

  const bonusChanged = settings && Number(welcomeBonus) !== settings.welcomeBonusCredits

  return (
    <div className="space-y-6 max-w-lg">
      <h2 className="text-xl font-bold text-textPrimary">Settings</h2>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <User className="h-4 w-4" /> Admin Profile
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="h-16 w-16 rounded-2xl bg-gradient-primary flex items-center justify-center overflow-hidden">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="avatar" className="h-full w-full object-cover" />
              ) : (
                <User className="h-8 w-8 text-white" />
              )}
            </div>
            <div>
              <p className="font-semibold text-textPrimary">{user?.displayName ?? 'Admin'}</p>
              <p className="text-sm text-textSecondary">{user?.email}</p>
              <p className="text-xs text-textSecondary mt-0.5">UID: {user?.uid}</p>
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Sliders className="h-4 w-4" /> App Settings
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-1.5">
            <Label htmlFor="welcomeBonus">Welcome bonus credits</Label>
            <div className="flex gap-2">
              <Input
                id="welcomeBonus"
                type="number"
                min={0}
                step={1}
                value={welcomeBonus}
                onChange={(e) => setWelcomeBonus(e.target.value)}
                className="w-32"
              />
              <Button
                onClick={handleSaveBonus}
                disabled={!bonusChanged || updateMut.isPending}
              >
                {updateMut.isPending ? 'Saving…' : 'Save'}
              </Button>
            </div>
            <p className="text-xs text-textSecondary">
              Credits granted to new users on first sign-in. Stored at{' '}
              <code className="bg-surfaceDark2 px-1.5 py-0.5 rounded text-textPrimary">
                settings/global
              </code>
              .
            </p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-4 w-4" /> Access
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <p className="text-sm text-textSecondary">
            Your account has admin access to this panel. Permissions are managed via the{' '}
            <code className="bg-surfaceDark2 px-1.5 py-0.5 rounded text-textPrimary">adminpanel/{'{uid}'}</code>{' '}
            Firestore collection — only editable through the Firebase Console.
          </p>
          <p className="text-xs text-textSecondary">
            Firebase project: <strong className="text-textPrimary">imagelabs-ai</strong>
          </p>
        </CardContent>
      </Card>

      <Card className="border-danger/30">
        <CardHeader>
          <CardTitle className="text-danger">Sign Out</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-textSecondary mb-4">
            You will be redirected to the login page.
          </p>
          <Button variant="destructive" onClick={signOut} className="gap-2">
            <LogOut className="h-4 w-4" />
            Sign Out
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
