import { Loader2 } from 'lucide-react'
import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, Outlet, useLocation, useRouteError } from 'react-router'
import { AppShell } from '@/components/app/AppShell'
import { Button } from '@/components/ui/button'
import { useMe } from '@/lib/hooks'

const Dashboard = lazy(() => import('@/features/dashboard/Dashboard'))
const AuthPage = lazy(() => import('@/features/auth/AuthPage'))
const TutorPage = lazy(() => import('@/features/tutor/TutorPage'))
const QuestionBank = lazy(() => import('@/features/questions/QuestionBank'))
const QuestionDetail = lazy(() => import('@/features/questions/QuestionDetail'))
const AnswerQuestion = lazy(() => import('@/features/questions/AnswerQuestion'))
const InterviewHome = lazy(() => import('@/features/interview/InterviewHome'))
const InterviewRoom = lazy(() => import('@/features/interview/InterviewRoom'))
const InterviewReport = lazy(() => import('@/features/interview/InterviewReport'))
const Analytics = lazy(() => import('@/features/analytics/Analytics'))
const Notes = lazy(() => import('@/features/notes/Notes'))
const Settings = lazy(() => import('@/features/settings/Settings'))
const CommHome = lazy(() => import('@/features/communication/CommHome'))
const CommSession = lazy(() => import('@/features/communication/CommSession'))
const CommResult = lazy(() => import('@/features/communication/CommResult'))
const Phrasebook = lazy(() => import('@/features/communication/Phrasebook'))
const ResumeHome = lazy(() => import('@/features/resume/ResumeHome'))
const NewResumeWizard = lazy(() => import('@/features/resume/NewResumeWizard'))
const ResumeEditor = lazy(() => import('@/features/resume/ResumeEditor'))
const ProfileEditor = lazy(() => import('@/features/resume/ProfileEditor'))
const PrintPage = lazy(() => import('@/features/resume/PrintPage'))

function PageLoader() {
  return <div className="grid min-h-[50vh] place-items-center"><Loader2 className="size-6 animate-spin text-fg-subtle" /></div>
}

const S = (el: ReactNode) => <Suspense fallback={<PageLoader />}>{el}</Suspense>

function RequireAuth() {
  const { data, isLoading, error } = useMe()
  const loc = useLocation()
  if (isLoading) return <div className="grid min-h-dvh place-items-center"><Loader2 className="size-6 animate-spin text-fg-subtle" /></div>
  if (error || !data) return <Navigate to="/login" replace state={{ from: loc.pathname }} />
  return <Outlet />
}

function ErrorPage() {
  const err = useRouteError() as Error | undefined
  return (
    <div className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-xl font-semibold">Something went wrong</h1>
        <p className="mt-2 max-w-md text-sm text-fg-muted">{err?.message ?? 'Unexpected error'}</p>
        <Button className="mt-5" variant="primary" onClick={() => (window.location.href = '/')}>Back to dashboard</Button>
      </div>
    </div>
  )
}

export const router = createBrowserRouter([
  { path: '/login', element: S(<AuthPage mode="login" />) },
  { path: '/signup', element: S(<AuthPage mode="signup" />) },
  { path: '/resume-print/:id', element: <Suspense fallback={null}><PrintPage /></Suspense> },
  { path: '/onboarding', element: <Navigate to="/" replace /> },
  {
    element: <RequireAuth />,
    errorElement: <ErrorPage />,
    children: [
      { path: '/interview/:id/room', element: S(<InterviewRoom />) },
      {
        element: <AppShell />,
        children: [
          { path: '/', element: S(<Dashboard />) },
          { path: '/tutor', element: S(<TutorPage />) },
          { path: '/tutor/:threadId', element: S(<TutorPage />) },
          { path: '/questions', element: S(<QuestionBank />) },
          { path: '/questions/:id', element: S(<QuestionDetail />) },
          { path: '/questions/:id/answer', element: S(<AnswerQuestion />) },
          { path: '/practice/*', element: <Navigate to="/questions" replace /> },
          { path: '/interview', element: S(<InterviewHome />) },
          { path: '/interview/:id/report', element: S(<InterviewReport />) },
          { path: '/analytics', element: S(<Analytics />) },
          { path: '/notes', element: S(<Notes />) },
          { path: '/notes/:noteId', element: S(<Notes />) },
          { path: '/communication', element: S(<CommHome />) },
          { path: '/communication/session/:id', element: S(<CommResult />) },
          { path: '/communication/phrasebook', element: S(<Phrasebook />) },
          { path: '/communication/:exercise', element: S(<CommSession />) },
          { path: '/resume', element: S(<ResumeHome />) },
          { path: '/resume/new', element: S(<NewResumeWizard />) },
          { path: '/resume/profile', element: S(<ProfileEditor />) },
          { path: '/resume/:id', element: S(<ResumeEditor />) },
          { path: '/settings', element: S(<Settings />) },
          { path: '*', element: <Navigate to="/" replace /> },
        ],
      },
    ],
  },
])
