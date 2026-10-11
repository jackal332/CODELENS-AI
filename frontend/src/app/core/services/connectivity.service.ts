import { Injectable, NgZone, inject, signal, OnDestroy } from '@angular/core';
import { fromEvent, Subscription } from 'rxjs';

@Injectable({ providedIn: 'root' })
export class ConnectivityService implements OnDestroy {
  private readonly zone = inject(NgZone);
  private subs: Subscription[] = [];

  readonly offline = signal(!navigator.onLine);
  readonly serverUnreachable = signal(false);
  private failCount = 0;
  private retryTimer?: ReturnType<typeof setInterval>;

  start(): void {
    this.zone.runOutsideAngular(() => {
      this.subs.push(
        fromEvent(window, 'online').subscribe(() =>
          this.zone.run(() => this.offline.set(false))
        ),
        fromEvent(window, 'offline').subscribe(() =>
          this.zone.run(() => this.offline.set(true))
        )
      );
    });
  }

  reportServerFailure(): void {
    this.failCount += 1;
    if (this.failCount >= 2) {
      this.serverUnreachable.set(true);
      this.ensureRetry();
    }
  }

  reportServerSuccess(): void {
    this.failCount = 0;
    this.serverUnreachable.set(false);
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
      this.retryTimer = undefined;
    }
  }

  ngOnDestroy(): void {
    this.subs.forEach((s) => s.unsubscribe());
    if (this.retryTimer) {
      clearInterval(this.retryTimer);
    }
  }

  private ensureRetry(): void {
    if (this.retryTimer) {
      return;
    }
    this.retryTimer = setInterval(() => {
      // Soft ping — consumers may also retry their own requests.
      fetch(`${location.origin}/favicon.ico`, { method: 'HEAD', cache: 'no-store' }).catch(
        () => undefined
      );
    }, 10_000);
  }
}
