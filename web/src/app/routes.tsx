import { Route, Routes } from 'react-router'
import { PublicOnly, RequireAuth } from '@/auth/guards'
import { RequireWorkspace } from '@/features/workspace/require-workspace'
import { AdminSubscriptionsPage } from '@/pages/admin/admin-subscriptions-page'
import { ForgotPasswordPage } from '@/pages/auth/forgot-password-page'
import { LoginPage } from '@/pages/auth/login-page'
import { RegisterPage } from '@/pages/auth/register-page'
import { ResetPasswordPage } from '@/pages/auth/reset-password-page'
import { CampaignDetailPage } from '@/pages/campaigns/campaign-detail-page'
import { CampaignsPage } from '@/pages/campaigns/campaigns-page'
import { CatalogPage } from '@/pages/catalog/catalog-page'
import { CommentsPage } from '@/pages/comments/comments-page'
import { CompetitorsPage } from '@/pages/competitors/competitors-page'
import { ContentDetailPage } from '@/pages/content/content-detail-page'
import { ContentListPage } from '@/pages/content/content-list-page'
import { CreatePostPage } from '@/pages/content/create-post-page'
import { HomePage } from '@/pages/home-page'
import { InboxPage } from '@/pages/inbox/inbox-page'
import { InsightsPage } from '@/pages/insights/insights-page'
import { LandingPage } from '@/pages/landing/landing-page'
import { LegalPage } from '@/pages/legal/legal-page'
import { NewBusinessPage } from '@/pages/new-business-page'
import { NotFoundPage } from '@/pages/not-found-page'
import { OnboardingPage } from '@/pages/onboarding/onboarding-page'
import { ReportDetailPage } from '@/pages/reports/report-detail-page'
import { ReportsPage } from '@/pages/reports/reports-page'
import { SettingsPage } from '@/pages/settings/settings-page'
import { AppShell } from './layout/app-shell'

export function AppRoutes() {
  return (
    <Routes>
      <Route path="welcome" element={<LandingPage />} />
      <Route path="login" element={<PublicOnly><LoginPage /></PublicOnly>} />
      <Route path="register" element={<PublicOnly><RegisterPage /></PublicOnly>} />
      <Route path="forgot-password" element={<PublicOnly><ForgotPasswordPage /></PublicOnly>} />
      <Route path="reset-password" element={<ResetPasswordPage />} />
      <Route path="privacy" element={<LegalPage doc="privacy" />} />
      <Route path="terms" element={<LegalPage doc="terms" />} />
      <Route path="data-deletion" element={<LegalPage doc="dataDeletion" />} />
      <Route path="onboarding" element={<RequireAuth><OnboardingPage /></RequireAuth>} />
      <Route path="admin/subscriptions" element={<RequireAuth><AdminSubscriptionsPage /></RequireAuth>} />
      <Route element={<RequireAuth><RequireWorkspace><AppShell /></RequireWorkspace></RequireAuth>}>
        <Route index element={<HomePage />} />
        <Route path="businesses/new" element={<NewBusinessPage />} />
        <Route path="content" element={<ContentListPage />} />
        <Route path="content/new" element={<CreatePostPage />} />
        <Route path="content/:id" element={<ContentDetailPage />} />
        <Route path="campaigns" element={<CampaignsPage />} />
        <Route path="campaigns/:id" element={<CampaignDetailPage />} />
        <Route path="catalog" element={<CatalogPage />} />
        <Route path="competitors" element={<CompetitorsPage />} />
        <Route path="insights" element={<InsightsPage />} />
        <Route path="reports" element={<ReportsPage />} />
        <Route path="reports/:id" element={<ReportDetailPage />} />
        <Route path="comments" element={<CommentsPage />} />
        <Route path="inbox" element={<InboxPage />} />
        <Route path="inbox/:id" element={<InboxPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
