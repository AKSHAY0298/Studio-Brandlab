import { NavLink } from 'react-router-dom'
import { useState } from 'react'
import {
  LayoutDashboard,
  Tag,
  Sparkles,
  Users,
  Image,
  CreditCard,
  Cpu,
  MessageSquare,
  Receipt,
  Settings,
  ChevronLeft,
  ChevronRight,
  Zap,
} from 'lucide-react'
import { cn } from '@/lib/utils'

const navItems = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard', exact: true },
  { to: '/categories', icon: Tag, label: 'Categories' },
  { to: '/prompts', icon: Sparkles, label: 'Prompts' },
  { to: '/users', icon: Users, label: 'Users' },
  { to: '/generations', icon: Image, label: 'Generations' },
  { to: '/credit-packages', icon: CreditCard, label: 'Credit Packages' },
  { to: '/api-models', icon: Cpu, label: 'AI Models' },
  { to: '/chat-sessions', icon: MessageSquare, label: 'Chat Sessions' },
  { to: '/transactions', icon: Receipt, label: 'Transactions' },
  { to: '/settings', icon: Settings, label: 'Settings' },
]

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false)

  return (
    <aside
      className={cn(
        'flex flex-col h-screen bg-surfaceDark border-r border-surfaceDark2 transition-all duration-300 shrink-0',
        collapsed ? 'w-16' : 'w-60',
      )}
    >
      {/* Logo */}
      <div className={cn('flex items-center gap-3 px-4 py-5 border-b border-surfaceDark2', collapsed && 'px-3 justify-center')}>
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gradient-primary shadow-glow">
          <Zap className="h-4 w-4 text-white" />
        </div>
        {!collapsed && (
          <span className="font-bold text-textPrimary text-sm tracking-wide">BrandStudio</span>
        )}
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-4 px-2 space-y-0.5">
        {navItems.map(({ to, icon: Icon, label, exact }) => (
          <NavLink
            key={to}
            to={to}
            end={exact}
            className={({ isActive }) =>
              cn(
                'flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150',
                isActive
                  ? 'bg-primary/20 text-primary'
                  : 'text-textSecondary hover:bg-surfaceDark2 hover:text-textPrimary',
                collapsed && 'justify-center px-2',
              )
            }
            title={collapsed ? label : undefined}
          >
            <Icon className="h-4 w-4 shrink-0" />
            {!collapsed && <span>{label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Collapse toggle */}
      <button
        onClick={() => setCollapsed((c) => !c)}
        className={cn(
          'flex items-center gap-2 px-4 py-3 border-t border-surfaceDark2 text-textSecondary hover:text-textPrimary hover:bg-surfaceDark2 transition-colors text-xs font-medium',
          collapsed && 'justify-center px-2',
        )}
      >
        {collapsed ? <ChevronRight className="h-4 w-4" /> : (
          <>
            <ChevronLeft className="h-4 w-4" />
            <span>Collapse</span>
          </>
        )}
      </button>
    </aside>
  )
}
