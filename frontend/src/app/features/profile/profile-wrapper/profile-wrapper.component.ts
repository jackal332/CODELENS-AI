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
    <div class="profile-wrapper">
      <!-- Left Sidebar -->
      <aside class="profile-left"></aside>

      <!-- Main Content -->
      <main class="profile-main">
        <div class="profile-header">
          <div class="avatar-section">
            @if (auth.profile()?.avatarUrl) {
              <img [src]="auth.profile()?.avatarUrl" alt="Profile photo" class="avatar-image" />
            } @else {
              <div class="avatar-circle">{{ initials() }}</div>
            }
          </div>

          <div class="header-info">
            <h1 class="profile-name">{{ auth.profile()?.displayName }}</h1>
            <p class="profile-subtitle">{{ auth.profile()?.jobTitle || 'Team Member' }}</p>
            <div class="badges">
              <span class="status-badge active">
                <span class="dot"></span>ACTIVE
              </span>
              <span class="role-badge">{{ auth.role() }}</span>
            </div>
          </div>
        </div>

        <mat-divider></mat-divider>

        <!-- Profile Tabs -->
        <nav class="profile-tabs">
          <a routerLink="/profile/overview" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Profile</a>
          <a routerLink="/profile/security" routerLinkActive="active">Security</a>
          <a routerLink="/profile/connected-accounts" routerLinkActive="active">Connected accounts</a>
          <a routerLink="/profile/api-tokens" routerLinkActive="active">API tokens</a>
          <a routerLink="/profile/privacy" routerLinkActive="active">Data & privacy</a>
        </nav>

        <mat-divider></mat-divider>

        <!-- Content Area -->
        <div class="profile-content">
          <router-outlet></router-outlet>
        </div>
      </main>

      <!-- Right Sidebar Quick Actions -->
      <aside class="profile-right"></aside>
    </div>
  `,
  styles: [`
    .profile-wrapper {
      display: grid;
      grid-template-columns: 1fr 6fr 1fr;
      gap: 2rem;
      padding: 2rem;
      max-width: 100%;
      margin: 0 auto;
    }

    .profile-left,
    .profile-right {
      /* Empty sidebars for layout balance */
    }

    .profile-main {
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
      background: white;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
      overflow: hidden;
    }

    /* Header Section */
    .profile-header {
      display: grid;
      grid-template-columns: 120px 1fr;
      gap: 2rem;
      align-items: start;
      padding: 2rem;
      background: white;
    }

    .avatar-section {
      display: flex;
      justify-content: center;
      align-items: center;
    }

    .avatar-image,
    .avatar-circle {
      width: 120px;
      height: 120px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 2.5rem;
      font-weight: 700;
      border: 3px solid #e74c3c;
    }

    .avatar-image {
      object-fit: cover;
      border-color: #e74c3c;
    }

    .avatar-circle {
      background: linear-gradient(135deg, #e74c3c, #c0392b);
      color: white;
    }

    .header-info {
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .profile-name {
      font-size: 1.8rem;
      font-weight: 700;
      margin: 0;
      color: #333;
    }

    .profile-subtitle {
      font-size: 1rem;
      color: #999;
      margin: 0;
    }

    .badges {
      display: flex;
      gap: 1rem;
      margin-top: 0.5rem;
    }

    .status-badge,
    .role-badge {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      padding: 0.4rem 0.8rem;
      border-radius: 4px;
      font-size: 0.75rem;
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }

    .status-badge {
      background: #e8f5e9;
      color: #2e7d32;
    }

    .status-badge.active .dot {
      display: inline-block;
      width: 6px;
      height: 6px;
      border-radius: 50%;
      background: #4caf50;
    }

    .role-badge {
      background: #f3e5f5;
      color: #6a1b9a;
    }

    /* Tabs */
    .profile-tabs {
      display: flex;
      flex-wrap: wrap;
      gap: 2rem;
      padding: 1.5rem 2rem;
      border-bottom: 1px solid #e0e0e0;
      width: 100%;
      background: #f9f9f9;
    }

    .profile-tabs a {
      text-decoration: none;
      color: #999;
      font-size: 0.95rem;
      font-weight: 500;
      padding-bottom: 0.5rem;
      border-bottom: 2px solid transparent;
      transition: all 0.2s ease;
      cursor: pointer;
      white-space: nowrap;

      &:hover {
        color: #333;
      }

      &.active {
        color: #333;
        border-bottom-color: #e74c3c;
      }
    }

    /* Content Area */
    .profile-content {
      padding: 2rem;
      display: flex;
      flex-direction: column;
      gap: 1.5rem;
    }

    /* Right Sidebar Quick Actions */
    .profile-right {
      /* Empty */
    }

    /* Responsive */
    @media (max-width: 1024px) {
      .profile-wrapper {
        grid-template-columns: 1fr;
        gap: 1.5rem;
      }

      .profile-right {
        position: static;
      }
    }

    @media (max-width: 640px) {
      .profile-wrapper {
        padding: 1rem;
      }

      .profile-header {
        grid-template-columns: 80px 1fr;
        gap: 1rem;
        padding: 1.5rem;
      }

      .avatar-image,
      .avatar-circle {
        width: 80px;
        height: 80px;
        font-size: 1.5rem;
      }

      .profile-name {
        font-size: 1.3rem;
      }

      .profile-tabs {
        padding: 1rem;
        gap: 1rem;
      }

      .profile-tabs a {
        font-size: 0.85rem;
      }

      .profile-content {
        padding: 1rem;
        gap: 1rem;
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
