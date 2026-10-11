import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-skeleton-loader',
  standalone: true,
  template: `
    <div class="skeleton-wrap" aria-busy="true" aria-live="polite">
      @for (row of rows; track $index) {
        <div class="line" [style.width.%]="widths[$index % widths.length]"></div>
      }
    </div>
  `,
  styles: [
    `
      .skeleton-wrap {
        display: grid;
        gap: 0.75rem;
        padding: 0.5rem 0;
      }
      .line {
        height: 1rem;
        border-radius: 6px;
        background: linear-gradient(90deg, #1e293b 0%, #334155 50%, #1e293b 100%);
        background-size: 200% 100%;
        animation: shimmer 1.4s ease-in-out infinite;
      }
      @keyframes shimmer {
        0% {
          background-position: 100% 0;
        }
        100% {
          background-position: -100% 0;
        }
      }
    `,
  ],
})
export class SkeletonLoaderComponent {
  @Input() count = 5;
  readonly widths = [92, 78, 88, 64, 84, 70];

  get rows(): number[] {
    return Array.from({ length: this.count });
  }
}
