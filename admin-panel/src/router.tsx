import { createBrowserRouter, Outlet, useLocation } from 'react-router-dom'
import { AdminGuard } from '@/components/layout/AdminGuard'
import { Sidebar } from '@/components/layout/Sidebar'
import { TopBar } from '@/components/layout/TopBar'
import LoginPage from '@/pages/LoginPage'
import DashboardPage from '@/pages/DashboardPage'
import CategoriesPage from '@/pages/CategoriesPage'
import PromptsPage from '@/pages/PromptsPage'
import PromptEditorPage from '@/pages/PromptEditorPage'
import UsersPage from '@/pages/UsersPage'
import UserDetailPage from '@/pages/UserDetailPage'
import GenerationsPage from '@/pages/GenerationsPage'
import CreditPackagesPage from '@/pages/CreditPackagesPage'
import ApiModelsPage from '@/pages/ApiModelsPage'
import ChatSessionsPage from '@/pages/ChatSessionsPage'
import TransactionsPage from '@/pages/TransactionsPage'
import SettingsPage from '@/pages/SettingsPage'

const PAGE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/categories': 'Categories',
  '/prompts': 'Prompts',
  '/prompts/new': 'New Prompt',
  '/users': 'Users',
  '/generations': 'Generations',
  '/credit-packages': 'Credit Packages',
  '/api-models': 'AI Models',
  '/chat-sessions': 'Chat Sessions',
  '/transactions': 'Transactions',
  '/settings': 'Settings',
}

function AppShell() {
  const { pathname } = useLocation()
  const title = PAGE_TITLES[pathname] ?? 'Admin'
  return (
    <AdminGuard>
      <div className="flex h-screen overflow-hidden bg-bgDark">
        <Sidebar />
        <div className="flex flex-1 flex-col overflow-hidden min-w-0">
          <TopBar title={title} />
          <main className="flex-1 overflow-y-auto p-6">
            <Outlet />
          </main>
        </div>
      </div>
    </AdminGuard>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: <LoginPage /> },
  {
    element: <AppShell />,
    children: [
      { path: '/', element: <DashboardPage /> },
      { path: '/categories', element: <CategoriesPage /> },
      { path: '/prompts', element: <PromptsPage /> },
      { path: '/prompts/new', element: <PromptEditorPage /> },
      { path: '/prompts/:id/edit', element: <PromptEditorPage /> },
      { path: '/users', element: <UsersPage /> },
      { path: '/users/:uid', element: <UserDetailPage /> },
      { path: '/generations', element: <GenerationsPage /> },
      { path: '/credit-packages', element: <CreditPackagesPage /> },
      { path: '/api-models', element: <ApiModelsPage /> },
      { path: '/chat-sessions', element: <ChatSessionsPage /> },
      { path: '/transactions', element: <TransactionsPage /> },
      { path: '/settings', element: <SettingsPage /> },
    ],
  },
])
