import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-dashboard-redirect',
  standalone: true,
  template: `<p i18n>Loading dashboard…</p>`,
})
export class DashboardRedirectComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  ngOnInit(): void {
    const role = this.auth.role();
    const map: Record<string, string> = {
      ADMIN: '/dashboard/admin',
      TEAM_LEAD: '/dashboard/team-lead',
      DEVELOPER: '/dashboard/developer',
    };
    void this.router.navigateByUrl(map[role || 'DEVELOPER'] || '/dashboard/developer');
  }
}
