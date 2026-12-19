import { LogOut, User } from 'lucide-react'
import { useAdminAuth } from '@/hooks/useAdminAuth'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'

interface TopBarProps {
  title: string
}

export function TopBar({ title }: TopBarProps) {
  const { user, signOut } = useAdminAuth()

  return (
    <header className="flex items-center justify-between h-16 px-6 border-b border-surfaceDark2 bg-surfaceDark shrink-0">
      <h1 className="text-lg font-semibold text-textPrimary">{title}</h1>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm" className="gap-2">
            <div className="h-7 w-7 rounded-full bg-gradient-primary flex items-center justify-center">
              {user?.photoURL ? (
                <img src={user.photoURL} alt="avatar" className="h-7 w-7 rounded-full object-cover" />
              ) : (
                <User className="h-3.5 w-3.5 text-white" />
              )}
            </div>
            <span className="text-sm text-textSecondary hidden sm:block max-w-[120px] truncate">
              {user?.email ?? 'Admin'}
            </span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-52">
          <DropdownMenuLabel>{user?.email}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            className="text-danger focus:text-danger focus:bg-danger/10 cursor-pointer"
            onClick={() => signOut()}
          >
            <LogOut className="mr-2 h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  )
}
