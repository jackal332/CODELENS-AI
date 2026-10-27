import { Injectable, inject, NgZone, OnDestroy } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { fromEvent, merge, Subscription, timer } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { AuthService } from './auth.service';
import { WorkspaceService } from './workspace.service';
import { IdleWarningDialogComponent } from '../layout/idle-warning/idle-warning-dialog.component';

const WARNING_MS = 60_000;

@Injectable({ providedIn: 'root' })
export class IdleTimeoutService implements OnDestroy {
  private readonly auth = inject(AuthService);
  private readonly workspace = inject(WorkspaceService);
  private readonly dialog = inject(MatDialog);
  private readonly zone = inject(NgZone);

  private activitySub?: Subscription;
  private idleTimer?: ReturnType<typeof setTimeout>;
  private warningOpen = false;
  private idleMs = 30 * 60 * 1000;

  start(): void {
    this.stop();
    this.workspace.organization().subscribe({
      next: (org) => {
        const minutes = org.idleTimeoutMinutes || 30;
        this.idleMs = Math.min(120, Math.max(15, minutes)) * 60 * 1000;
        this.resetIdleTimer();
      },
      error: () => this.resetIdleTimer(),
    });
    this.zone.runOutsideAngular(() => {
      this.activitySub = merge(
        fromEvent(document, 'click'),
        fromEvent(document, 'keydown'),
        fromEvent(document, 'mousemove'),
        fromEvent(document, 'scroll')
      )
        .pipe(debounceTime(500))
        .subscribe(() => this.resetIdleTimer());
    });
    this.resetIdleTimer();
  }

  stop(): void {
    this.activitySub?.unsubscribe();
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
    }
    this.warningOpen = false;
  }

  ngOnDestroy(): void {
    this.stop();
  }

  private resetIdleTimer(): void {
    if (this.idleTimer) {
      clearTimeout(this.idleTimer);
    }
    if (!this.auth.isAuthenticated()) {
      return;
    }
    this.idleTimer = setTimeout(() => this.showWarning(), this.idleMs);
  }

  private showWarning(): void {
    if (this.warningOpen || !this.auth.isAuthenticated()) {
      return;
    }
    this.warningOpen = true;
    this.zone.run(() => {
      const ref = this.dialog.open(IdleWarningDialogComponent, {
        disableClose: true,
        width: '400px',
        data: { countdownSeconds: WARNING_MS / 1000 },
      });
      const autoLogout = timer(WARNING_MS).subscribe(() => {
        if (ref.getState() !== undefined) {
          ref.close(false);
        }
      });
      ref.afterClosed().subscribe((stay) => {
        autoLogout.unsubscribe();
        this.warningOpen = false;
        if (stay) {
          this.resetIdleTimer();
        } else {
          this.auth.logout('session_expired');
        }
      });
    });
  }
}
