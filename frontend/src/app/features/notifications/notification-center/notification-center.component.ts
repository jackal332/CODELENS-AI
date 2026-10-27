import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { NotificationService } from '../../../core/services/notification.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { NotificationItem } from '../../../core/models';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatIconModule, SkeletonLoaderComponent, EmptyStateComponent],
  template: `
    <section>
      <header class="head">
        <div>
          <h1 i18n>Notification center</h1>
          <p class="muted">{{ notifications.unreadCount() }} unread · gates, reviews, and invites</p>
        </div>
        <button mat-stroked-button (click)="notifications.markAllRead()" i18n>Mark all as read</button>
      </header>
      @if (loading) {
        <app-skeleton-loader />
      } @else if (!notifications.items().length) {
        <app-empty-state title="You're all caught up" message="Review completions, gate blocks, and invites will show here." />
      } @else {
        <ul class="inbox">
          @for (n of notifications.items(); track n.id) {
            <li [class.unread]="!n.read">
              <button type="button" (click)="open(n)">
                <div class="meta">
                  <span class="ops-chip" [class.danger]="n.severity === 'CRITICAL' || n.severity === 'HIGH'">
                    {{ n.type || 'SYSTEM' }}
                  </span>
                  <time>{{ n.createdAt | date: 'medium' }}</time>
                </div>
                <strong>{{ n.title }}</strong>
                <p>{{ n.body }}</p>
              </button>
            </li>
          }
        </ul>
      }
    </section>
  `,
  styles: [
    `
      .head { display: flex; justify-content: space-between; align-items: flex-start; gap: 1rem; flex-wrap: wrap; }
      h1 { font-family: var(--cl-display); margin: 0; }
      .muted { color: var(--cl-muted); margin: 0.35rem 0 0; }
      .inbox { list-style: none; padding: 0; margin: 1rem 0 0; display: grid; gap: 0.6rem; }
      .inbox li { background: #fff; border: 1px solid var(--cl-border); border-radius: 12px; }
      .inbox button { width: 100%; text-align: left; background: none; border: 0; padding: 1rem 1.1rem; cursor: pointer; }
      .unread { border-left: 4px solid var(--cl-accent); }
      .meta { display: flex; justify-content: space-between; gap: 1rem; font-size: 0.8rem; color: var(--cl-muted); }
      strong { display: block; margin: 0.35rem 0 0.2rem; }
      p { margin: 0; color: var(--cl-muted); }
    `,
  ],
})
export class NotificationCenterComponent implements OnInit {
  readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  loading = true;

  ngOnInit(): void {
    this.notifications.list().subscribe({
      next: () => (this.loading = false),
      error: () => (this.loading = false),
    });
  }

  open(n: NotificationItem): void {
    this.notifications.markRead(n.id).subscribe();
    if (n.link) void this.router.navigateByUrl(n.link);
  }
}
