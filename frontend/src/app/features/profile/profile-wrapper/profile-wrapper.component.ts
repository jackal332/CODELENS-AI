import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet, ActivatedRoute } from '@angular/router';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatDividerModule } from '@angular/material/divider';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-profile-wrapper',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    MatIconModule,
    MatButtonModule,
    MatDividerModule,
  ],
  template: `
    <div class="page-wrapper">
      <!-- Full Page Content - All Sections Combined -->
      <main class="profile-main">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
  styles: [`
    .page-wrapper {
      display: flex;
      flex-direction: column;
      gap: 0;
      padding: 0;
      max-width: 100%;
      margin: 0 auto;
      background: white;
      min-height: 100vh;
    }

    ::ng-deep .content {
      max-width: none !important;
      margin: 0 !important;
      padding: 0 !important;
    }

    /* Main Content Area - Full Width */
    .profile-main {
      flex: 1;
      padding: 2rem;
      display: flex;
      flex-direction: column;
      gap: 1rem;
      background: white;
      overflow-y: auto;
    }

    /* Responsive */
    @media (max-width: 1024px) {
      .profile-main {
        padding: 1.5rem;
      }
    }

    @media (max-width: 640px) {
      .profile-main {
        padding: 1rem;
        gap: 0.75rem;
      }
    }
  `],
})
export class ProfileWrapperComponent {
  readonly auth = inject(AuthService);

  initials(): string {
    const name = this.auth.profile()?.displayName || '';
    return name
      .split(' ')
      .map(w => w[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  }
}
