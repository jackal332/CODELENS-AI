import { DatePipe, JsonPipe } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatExpansionModule } from '@angular/material/expansion';
import { AuditService } from '../../../core/services/audit.service';
import { PaginatedTableComponent } from '../../../shared/components/paginated-table/paginated-table.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AuditEvent } from '../../../core/models';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [
    ReactiveFormsModule, DatePipe, JsonPipe, MatFormFieldModule, MatInputModule, MatButtonModule,
    MatTableModule, MatExpansionModule, PaginatedTableComponent, SkeletonLoaderComponent, EmptyStateComponent,
  ],
  templateUrl: './audit-log.component.html',
  styleUrl: './audit-log.component.scss',
})
export class AuditLogComponent implements OnInit {
  private readonly audit = inject(AuditService);
  private readonly fb = inject(FormBuilder);

  loading = true;
  rows: AuditEvent[] = [];
  total = 0;
  pageIndex = 0;
  pageSize = 25;
  columns = ['createdAt', 'actorId', 'action', 'entityType', 'entityId'];
  expanded: AuditEvent | null = null;

  readonly filters = this.fb.nonNullable.group({
    action: [''],
    entityId: [''],
    from: [''],
    to: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    const f = this.filters.getRawValue();
    this.audit
      .query({
        action: f.action || undefined,
        from: f.from ? new Date(f.from).toISOString() : undefined,
        to: f.to ? new Date(f.to).toISOString() : undefined,
        page: this.pageIndex,
        size: this.pageSize,
      })
      .subscribe({
        next: (page) => {
          let content = page.content || [];
          if (f.entityId) {
            content = content.filter((e) => e.entityId?.includes(f.entityId));
          }
          this.rows = content;
          this.total = page.totalElements ?? content.length;
          this.loading = false;
        },
        error: () => (this.loading = false),
      });
  }

  onPage(e: { pageIndex: number; pageSize: number }): void {
    this.pageIndex = e.pageIndex;
    this.pageSize = e.pageSize;
    this.load();
  }

  toggle(row: AuditEvent): void {
    this.expanded = this.expanded?.id === row.id ? null : row;
  }
}
