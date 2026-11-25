import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

export const routes: Routes = [
  // ── Landing ───────────────────────────────────────────────────────────────
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/marketing/landing/landing.component').then((m) => m.LandingComponent),
  },

  // ── Auth (public) ─────────────────────────────────────────────────────────
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'login/mfa',
    loadComponent: () =>
      import('./features/auth/mfa/mfa.component').then((m) => m.MfaComponent),
  },
  {
    path: 'login/oauth/callback',
    loadComponent: () =>
      import('./features/auth/oauth-callback/oauth-callback.component').then(
        (m) => m.OauthCallbackComponent
      ),
  },
  {
    path: 'forgot-password',
    loadComponent: () =>
      import('./features/auth/forgot-password/forgot-password.component').then(
        (m) => m.ForgotPasswordComponent
      ),
  },
  {
    path: 'reset-password/:token',
    loadComponent: () =>
      import('./features/auth/reset-password/reset-password.component').then(
        (m) => m.ResetPasswordComponent
      ),
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register.component').then((m) => m.RegisterComponent),
  },
  {
    path: 'accept-invitation/:token',
    loadComponent: () =>
      import('./features/auth/accept-invitation/accept-invitation.component').then(
        (m) => m.AcceptInvitationComponent
      ),
  },

  // ── Error / fallback (public) ─────────────────────────────────────────────
  {
    path: '404',
    loadComponent: () =>
      import('./features/errors/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
  {
    path: 'error',
    loadComponent: () =>
      import('./features/errors/error-page/error-page.component').then((m) => m.ErrorPageComponent),
  },

  // ── Authenticated shell ───────────────────────────────────────────────────
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./core/layout/shell/shell.component').then((m) => m.ShellComponent),
    children: [
      {
        path: 'not-authorized',
        loadComponent: () =>
          import('./features/auth/not-authorized/not-authorized.component').then(
            (m) => m.NotAuthorizedComponent
          ),
      },

      // ── Dashboards ────────────────────────────────────────────────────────
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/dashboard-redirect/dashboard-redirect.component').then(
            (m) => m.DashboardRedirectComponent
          ),
      },
      {
        path: 'dashboard/admin',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/dashboard/admin-dashboard/admin-dashboard.component').then(
            (m) => m.AdminDashboardComponent
          ),
      },
      {
        path: 'dashboard/system-admin',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/dashboard/system-admin-dashboard/system-admin-dashboard.component').then(
            (m) => m.SystemAdminDashboardComponent
          ),
      },
      {
        path: 'dashboard/team-lead',
        canActivate: [roleGuard('TEAM_LEAD')],
        loadComponent: () =>
          import('./features/dashboard/team-lead-dashboard/team-lead-dashboard.component').then(
            (m) => m.TeamLeadDashboardComponent
          ),
      },
      {
        path: 'dashboard/developer',
        canActivate: [roleGuard('DEVELOPER')],
        loadComponent: () =>
          import('./features/dashboard/developer-dashboard/developer-dashboard.component').then(
            (m) => m.DeveloperDashboardComponent
          ),
      },

      // ── Repositories ──────────────────────────────────────────────────────
      {
        path: 'repositories',
        loadComponent: () =>
          import('./features/repositories/repository-list/repository-list.component').then(
            (m) => m.RepositoryListComponent
          ),
      },
      {
        path: 'repositories/connect',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/repositories/repository-connect/repository-connect.component').then(
            (m) => m.RepositoryConnectComponent
          ),
      },
      {
        path: 'repositories/:id',
        loadComponent: () =>
          import('./features/repositories/repository-detail/repository-detail.component').then(
            (m) => m.RepositoryDetailComponent
          ),
      },
      {
        path: 'repositories/:id/config',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        canDeactivate: [unsavedChangesGuard],
        loadComponent: () =>
          import('./features/repositories/repository-config/repository-config.component').then(
            (m) => m.RepositoryConfigComponent
          ),
      },
      {
        path: 'repositories/:id/team',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/repositories/repository-team/repository-team.component').then(
            (m) => m.RepositoryTeamComponent
          ),
      },
      {
        path: 'repositories/:id/connection',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/repositories/repository-connection/repository-connection.component').then(
            (m) => m.RepositoryConnectionComponent
          ),
      },
      {
        path: 'repositories/:id/pull-requests',
        loadComponent: () =>
          import('./features/pull-requests/pr-list/pr-list.component').then(
            (m) => m.PrListComponent
          ),
      },

      // ── Pull requests ─────────────────────────────────────────────────────
      {
        path: 'pull-requests/:id',
        loadComponent: () =>
          import('./features/pull-requests/pr-detail/pr-detail.component').then(
            (m) => m.PrDetailComponent
          ),
      },
      {
        path: 'pull-requests/:id/diff',
        loadComponent: () =>
          import('./features/pull-requests/pr-diff/pr-diff.component').then(
            (m) => m.PrDiffComponent
          ),
      },
      {
        path: 'pull-requests/:id/findings',
        loadComponent: () =>
          import('./features/pull-requests/pr-findings/pr-findings.component').then(
            (m) => m.PrFindingsComponent
          ),
      },

      // ── Analytics ─────────────────────────────────────────────────────────
      {
        path: 'analytics',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/analytics/analytics-home/analytics-home.component').then(
            (m) => m.AnalyticsHomeComponent
          ),
      },
      {
        path: 'analytics/repository/:id',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/analytics/analytics-repository/analytics-repository.component').then(
            (m) => m.AnalyticsRepositoryComponent
          ),
      },
      {
        path: 'analytics/team/:id',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/analytics/analytics-team/analytics-team.component').then(
            (m) => m.AnalyticsTeamComponent
          ),
      },

      // ── Notifications ─────────────────────────────────────────────────────
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notification-center/notification-center.component').then(
            (m) => m.NotificationCenterComponent
          ),
      },

      // ── Profile (/profile/*) ──────────────────────────────────────────────
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile-wrapper/profile-wrapper.component').then(
            (m) => m.ProfileWrapperComponent
          ),
        children: [
          {
            path: 'overview',
            loadComponent: () =>
              import('./features/profile/profile-overview/profile-overview.component').then(
                (m) => m.ProfileOverviewComponent
              ),
          },
          {
            path: 'security',
            loadComponent: () =>
              import('./features/profile/profile-security/profile-security.component').then(
                (m) => m.ProfileSecurityComponent
              ),
          },
          {
            path: 'connected-accounts',
            loadComponent: () =>
              import('./features/profile/profile-connected-accounts/profile-connected-accounts.component').then(
                (m) => m.ProfileConnectedAccountsComponent
              ),
          },
          {
            path: 'api-tokens',
            loadComponent: () =>
              import('./features/profile/profile-api-tokens/profile-api-tokens.component').then(
                (m) => m.ProfileApiTokensComponent
              ),
          },
          {
            path: 'privacy',
            loadComponent: () =>
              import('./features/profile/profile-privacy/profile-privacy.component').then(
                (m) => m.ProfilePrivacyComponent
              ),
          },
          {
            path: '',
            pathMatch: 'full',
            redirectTo: 'overview',
          },
        ],
      },
      {
        path: 'profile/verify-email/:token',
        loadComponent: () =>
          import('./features/profile/verify-email/verify-email.component').then(
            (m) => m.VerifyEmailComponent
          ),
      },

      // ── Legacy settings aliases (keep for backward compat) ────────────────
      {
        path: 'settings/profile',
        loadComponent: () =>
          import('./features/settings/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'settings/notifications',
        redirectTo: 'profile/overview',
        pathMatch: 'full',
      },
      {
        path: 'settings/organization',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/settings/organization/organization.component').then(
            (m) => m.OrganizationComponent
          ),
      },
      {
        path: 'settings/api-keys',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/settings/api-keys/api-keys.component').then((m) => m.ApiKeysComponent),
      },
      {
        path: 'settings/users',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/settings/users/users.component').then((m) => m.UsersComponent),
      },

      // ── Admin console (/admin/*) ──────────────────────────────────────────
      {
        path: 'admin/users',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/admin-users/admin-users.component').then(
            (m) => m.AdminUsersComponent
          ),
      },
      {
        path: 'admin/teams',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/admin-teams/admin-teams.component').then(
            (m) => m.AdminTeamsComponent
          ),
      },
      {
        path: 'admin/repositories',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/settings/users/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'admin/organization',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/settings/organization/organization.component').then(
            (m) => m.OrganizationComponent
          ),
      },
      {
        path: 'admin/api-keys',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/admin-api-keys/admin-api-keys.component').then(
            (m) => m.AdminApiKeysComponent
          ),
      },
      {
        path: 'admin/ai-usage',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/admin-ai-usage/admin-ai-usage.component').then(
            (m) => m.AdminAiUsageComponent
          ),
      },
      {
        path: 'admin/security',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/admin-security/admin-security.component').then(
            (m) => m.AdminSecurityComponent
          ),
      },
      {
        path: 'admin/security-management',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/security-management/security-management.component').then(
            (m) => m.SecurityManagementComponent
          ),
      },
      {
        path: 'admin/security-events',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/security-events/security-events.component').then(
            (m) => m.SecurityEventsComponent
          ),
      },
      {
        path: 'admin/login-history',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/login-history/login-history.component').then(
            (m) => m.LoginHistoryComponent
          ),
      },
      {
        path: 'admin/system-health',
        canActivate: [roleGuard('ADMIN')],
        loadComponent: () =>
          import('./features/admin/admin-system-health/admin-system-health.component').then(
            (m) => m.AdminSystemHealthComponent
          ),
      },

      // ── Audit log ─────────────────────────────────────────────────────────
      {
        path: 'audit-log',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/audit/audit-log/audit-log.component').then((m) => m.AuditLogComponent),
      },
    ],
  },

  // ── Wildcard → 404 ────────────────────────────────────────────────────────
  {
    path: '**',
    loadComponent: () =>
      import('./features/errors/not-found/not-found.component').then((m) => m.NotFoundComponent),
  },
];
