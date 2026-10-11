import { DatePipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatListModule } from '@angular/material/list';
import { NotificationService } from '../../../core/services/notification.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';

@Component({
  selector: 'app-notification-center',
  standalone: true,
  imports: [DatePipe, MatButtonModule, MatListModule, SkeletonLoaderComponent, EmptyStateComponent],
  template: `
    <section>
      <header class="head">
        <h1 i18n>Notifications</h1>
        <button mat-stroked-button (click)="notifications.markAllRead()" i18n>Mark all as read</button>
      </header>
      @if (loading) {
        <app-skeleton-loader />
      } @else if (!notifications.items().length) {
        <app-empty-state title="You're all caught up" message="Review completions and gate blocks will show here." />
      } @else {
        <mat-nav-list>
          @for (n of notifications.items(); track n.id) {
            <a mat-list-item (click)="open(n.id, n.link)" [class.unread]="!n.read">
              <span matListItemTitle>{{ n.title }}</span>
              <span matListItemLine>{{ n.body }}</span>
              <span matListItemMeta>{{ n.createdAt | date: 'medium' }}</span>
            </a>
          }
        </mat-nav-list>
      }
    </section>
  `,
  styles: [
    `
      .head { display: flex; justify-content: space-between; align-items: center; }
      h1 { font-family: var(--cl-display); }
      .unread { border-left: 3px solid var(--cl-accent); }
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

  open(id: string, link?: string): void {
    this.notifications.markRead(id).subscribe();
    if (link) void this.router.navigateByUrl(link);
  }
}
