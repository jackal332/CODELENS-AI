import { Component, inject } from '@angular/core';
import { ConnectivityService } from '../../services/connectivity.service';

@Component({
  selector: 'app-offline-banner',
  standalone: true,
  template: `
    @if (connectivity.offline()) {
      <div class="banner offline" role="alert" i18n>
        You are offline — reconnect to continue. Actions are blocked until you are back online.
      </div>
    } @else if (connectivity.serverUnreachable()) {
      <div class="banner server" role="alert" i18n>
        Having trouble connecting — retrying…
      </div>
    }
  `,
  styles: [
    `
      .banner {
        padding: 0.65rem 1rem;
        text-align: center;
        font-size: 0.9rem;
        font-weight: 500;
      }
      .offline {
        background: #7a2e0e;
        color: #fff8f3;
      }
      .server {
        background: #0f3d4c;
        color: #e8f6fa;
      }
    `,
  ],
})
export class OfflineBannerComponent {
  readonly connectivity = inject(ConnectivityService);
}
