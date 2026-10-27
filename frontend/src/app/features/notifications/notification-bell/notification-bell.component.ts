import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatBadgeModule } from '@angular/material/badge';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { Router } from '@angular/router';
import { NotificationService } from '../../../core/services/notification.service';
import { DatePipe } from '@angular/common';
import { NotificationItem } from '../../../core/models';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [RouterLink, MatBadgeModule, MatButtonModule, MatIconModule, MatMenuModule, DatePipe],
  template: `
    <button
      mat-icon-button
      [matMenuTriggerFor]="menu"
      [matBadge]="notifications.unreadCount() || null"
      matBadgeColor="warn"
      matBadgeSize="small"
      aria-label="Notifications"
    >
      <mat-icon>notifications</mat-icon>
    </button>
    <mat-menu #menu="matMenu" class="notif-menu">
      <div class="head" (click)="$event.stopPropagation()">
        <strong i18n>Notifications</strong>
        <button mat-button type="button" (click)="notifications.markAllRead()" i18n>Mark all read</button>
      </div>
      @for (n of notifications.items().slice(0, 8); track n.id) {
        <button mat-menu-item (click)="open(n)" [class.unread]="!n.read">
          <span>{{ n.title }}</span>
          <small>{{ n.createdAt | date: 'short' }}</small>
        </button>
      } @empty {
        <button mat-menu-item disabled i18n>No notifications</button>
      }
      <a mat-menu-item routerLink="/notifications" i18n>Open notification center</a>
    </mat-menu>
  `,
  styles: [
    `
      .head { display: flex; justify-content: space-between; align-items: center; padding: 0.5rem 1rem; min-width: 280px; }
      .unread { font-weight: 700; }
      small { display: block; opacity: 0.7; }
    `,
  ],
})
export class NotificationBellComponent {
  readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  open(n: NotificationItem): void {
    this.notifications.markRead(n.id).subscribe();
    if (n.link) void this.router.navigateByUrl(n.link);
  }
}
