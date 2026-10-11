import { Component, EventEmitter, Input, Output, OnChanges } from '@angular/core';
import { MatPaginatorModule, PageEvent } from '@angular/material/paginator';
import { ActivatedRoute, Router } from '@angular/router';
import { inject } from '@angular/core';

@Component({
  selector: 'app-paginated-table',
  standalone: true,
  imports: [MatPaginatorModule],
  template: `
    <div class="pager">
      <ng-content></ng-content>
      <mat-paginator
        [length]="total"
        [pageIndex]="pageIndex"
        [pageSize]="pageSize"
        [pageSizeOptions]="[10, 25, 50, 100]"
        [showFirstLastButtons]="true"
        (page)="onPage($event)"
        aria-label="Pagination"
      />
    </div>
  `,
  styles: [
    `
      .pager {
        display: grid;
        gap: 0.5rem;
      }
    `,
  ],
})
export class PaginatedTableComponent implements OnChanges {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  @Input() total = 0;
  @Input() pageIndex = 0;
  @Input() pageSize = 25;
  @Input() syncUrl = true;
  @Output() pageChange = new EventEmitter<{ pageIndex: number; pageSize: number }>();

  ngOnChanges(): void {
    if (this.syncUrl) {
      const qp = this.route.snapshot.queryParamMap;
      const page = Number(qp.get('page') || '1') - 1;
      const size = Number(qp.get('size') || this.pageSize);
      if (!Number.isNaN(page) && page !== this.pageIndex) {
        this.pageIndex = Math.max(0, page);
      }
      if (!Number.isNaN(size) && size !== this.pageSize) {
        this.pageSize = size;
      }
    }
  }

  onPage(event: PageEvent): void {
    this.pageIndex = event.pageIndex;
    this.pageSize = event.pageSize;
    this.pageChange.emit({ pageIndex: event.pageIndex, pageSize: event.pageSize });
    if (this.syncUrl) {
      void this.router.navigate([], {
        relativeTo: this.route,
        queryParams: { page: event.pageIndex + 1, size: event.pageSize },
        queryParamsHandling: 'merge',
      });
    }
  }
}
