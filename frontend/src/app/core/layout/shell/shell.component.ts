import { Component, OnInit, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatToolbarModule } from '@angular/material/toolbar';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { AuthService } from '../../services/auth.service';
import { IdleTimeoutService } from '../../services/idle-timeout.service';
import { ConnectivityService } from '../../services/connectivity.service';
import { FeatureFlagService } from '../../services/feature-flag.service';
import { NotificationService } from '../../services/notification.service';
import { OfflineBannerComponent } from '../offline-banner/offline-banner.component';
import { NotificationBellComponent } from '../../../features/notifications/notification-bell/notification-bell.component';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    MatToolbarModule,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    MatSidenavModule,
    MatListModule,
    OfflineBannerComponent,
    NotificationBellComponent,
  ],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent implements OnInit {
  readonly auth = inject(AuthService);
  private readonly idle = inject(IdleTimeoutService);
  private readonly connectivity = inject(ConnectivityService);
  private readonly flags = inject(FeatureFlagService);
  private readonly notifications = inject(NotificationService);

  ngOnInit(): void {
    this.idle.start();
    this.connectivity.start();
    this.flags.load().subscribe();
    this.notifications.list().subscribe({ error: () => undefined });
  }

  logout(): void {
    this.idle.stop();
    this.auth.logout();
  }
}
