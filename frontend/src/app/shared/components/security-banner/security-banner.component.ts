import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';

export interface BannerStat {
  icon: string;
  label: string;
}

@Component({
  selector: 'app-security-banner',
  standalone: true,
  imports: [CommonModule, MatIconModule, MatButtonModule],
  template: `
    <div class="security-banner">
      <div class="banner-icon">
        <mat-icon>{{ icon }}</mat-icon>
      </div>
      <div class="banner-content">
        <div class="banner-label">SECURITY & AUDIT</div>
        <h1>{{ title }}</h1>
        <p>{{ description }}</p>
        
        @if (stats && stats.length > 0) {
          <div class="banner-stats">
            @for (stat of stats; track stat.label) {
              <div class="stat-item">
                <mat-icon>{{ stat.icon }}</mat-icon>
                <span>{{ stat.label }}</span>
              </div>
            }
          </div>
        }
      </div>
      <button mat-raised-button color="primary" class="refresh-btn" (click)="refresh()">
        <mat-icon>refresh</mat-icon>
        Refresh
      </button>
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: sticky;
      top: 0;
      z-index: 999;
      background: white;
    }

    .security-banner {
      background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%);
      border-radius: 12px;
      padding: 2rem;
      color: white;
      display: flex;
      align-items: flex-start;
      gap: 1.5rem;
      position: relative;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
      margin: 0.5cm;
    }

    .banner-icon {
      background: rgba(255, 255, 255, 0.2);
      padding: 1rem;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      flex-shrink: 0;
    }

    .banner-icon mat-icon {
      font-size: 48px;
      width: 48px;
      height: 48px;
    }

    .banner-content {
      flex: 1;
    }

    .banner-label {
      font-size: 0.75rem;
      font-weight: 600;
      letter-spacing: 1px;
      opacity: 0.9;
      margin-bottom: 0.5rem;
    }

    h1 {
      margin: 0 0 0.5rem 0;
      font-size: 2rem;
      font-weight: 700;
    }

    p {
      margin: 0;
      opacity: 0.9;
      font-size: 0.95rem;
    }

    .banner-stats {
      display: flex;
      gap: 2rem;
      margin-top: 1.5rem;
    }

    .stat-item {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.85rem;
      opacity: 0.95;
    }

    .stat-item mat-icon {
      font-size: 20px;
      width: 20px;
      height: 20px;
    }

    .refresh-btn {
      position: absolute;
      top: 2rem;
      right: 2rem;
      flex-shrink: 0;
    }

    @media (max-width: 768px) {
      .security-banner {
        flex-direction: column;
      }

      .banner-stats {
        flex-wrap: wrap;
        gap: 1rem;
      }

      .refresh-btn {
        position: static;
      }
    }
  `],
})
export class SecurityBannerComponent {
  @Input() icon: string = 'security';
  @Input() title: string = 'Security & Audit';
  @Input() description: string = 'Manage and monitor your security settings';
  @Input() stats: BannerStat[] = [
    { icon: 'shield', label: 'Security Status' },
    { icon: 'verified_user', label: 'System Protected' },
    { icon: 'admin_panel_settings', label: 'Enhanced Security' },
  ];
  @Input() onRefresh?: () => void;

  refresh(): void {
    if (this.onRefresh) {
      this.onRefresh();
    }
  }
}
