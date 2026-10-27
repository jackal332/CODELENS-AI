import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';
import { unsavedChangesGuard } from './core/guards/unsaved-changes.guard';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/marketing/landing/landing.component').then((m) => m.LandingComponent),
  },

  // Auth (public)
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login.component').then((m) => m.LoginComponent),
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

  // Authenticated shell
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

      // Dashboards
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

      // Repositories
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
        path: 'repositories/:id/pull-requests',
        loadComponent: () =>
          import('./features/pull-requests/pr-list/pr-list.component').then(
            (m) => m.PrListComponent
          ),
      },

      // Pull requests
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

      // Analytics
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

      // Notifications & settings
      {
        path: 'notifications',
        loadComponent: () =>
          import('./features/notifications/notification-center/notification-center.component').then(
            (m) => m.NotificationCenterComponent
          ),
      },
      {
        path: 'settings/profile',
        loadComponent: () =>
          import('./features/settings/profile/profile.component').then((m) => m.ProfileComponent),
      },
      {
        path: 'settings/notifications',
        loadComponent: () =>
          import('./features/settings/notification-prefs/notification-prefs.component').then(
            (m) => m.NotificationPrefsComponent
          ),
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
      {
        path: 'audit-log',
        canActivate: [roleGuard('ADMIN', 'TEAM_LEAD')],
        loadComponent: () =>
          import('./features/audit/audit-log/audit-log.component').then((m) => m.AuditLogComponent),
      },
    ],
  },

  { path: '**', redirectTo: '' },
];
