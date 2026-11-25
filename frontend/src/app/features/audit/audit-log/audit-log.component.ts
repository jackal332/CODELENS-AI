import { DatePipe, JsonPipe, CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatExpansionModule } from '@angular/material/expansion';
import { MatChipsModule } from '@angular/material/chips';
import { MatPaginatorModule } from '@angular/material/paginator';
import { MatMenuModule } from '@angular/material/menu';
import { AuditService } from '../../../core/services/audit.service';
import { PaginatedTableComponent } from '../../../shared/components/paginated-table/paginated-table.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { AuditEvent } from '../../../core/models';

@Component({
  selector: 'app-audit-log',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    FormsModule,
    DatePipe,
    JsonPipe,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatExpansionModule,
    MatChipsModule,
    MatPaginatorModule,
    MatMenuModule,
    PaginatedTableComponent,
    SkeletonLoaderComponent,
    EmptyStateComponent,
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
  columns = ['auditId', 'createdAt', 'user', 'action', 'module', 'resource', 'description', 'ipAddress', 'correlationId', 'status', 'actions'];
  expanded: AuditEvent | null = null;

  stats = {
    trackActivity: 32,
    securityEvents: 50,
    systemChanges: 86
  };

  readonly filters = this.fb.nonNullable.group({
    search: [''],
    module: ['all'],
    action: ['all'],
    status: ['all'],
    dateFrom: [''],
    dateTo: [''],
  });

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading = true;
    const f = this.filters.getRawValue();
    this.audit
      .query({
        action: f.action !== 'all' ? f.action : undefined,
        from: f.dateFrom ? new Date(f.dateFrom).toISOString() : undefined,
        to: f.dateTo ? new Date(f.dateTo).toISOString() : undefined,
        page: this.pageIndex,
        size: this.pageSize,
      })
      .subscribe({
        next: (page) => {
          let content = page.content || [];
          if (f.search) {
            content = content.filter((e) =>
              e.action?.toLowerCase().includes(f.search.toLowerCase()) ||
              e.entityId?.toLowerCase().includes(f.search.toLowerCase())
            );
          }
          if (f.module !== 'all') {
            content = content.filter((e) => e.entityType?.toLowerCase() === f.module.toLowerCase());
          }
          if (f.status !== 'all') {
            content = content.filter((e) => (f.status === 'success'));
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

  applyFilters(): void {
    this.pageIndex = 0;
    this.load();
  }

  clearFilters(): void {
    this.filters.reset({
      search: '',
      module: 'all',
      action: 'all',
      status: 'all',
      dateFrom: '',
      dateTo: '',
    });
    this.applyFilters();
  }

  refresh(): void {
    this.load();
  }

  getDescription(row: AuditEvent): string {
    const action = row.action || '';
    const entity = row.entityType || 'resource';
    const entityId = row.entityId ? ` ${row.entityId.substring(0, 8)}` : '';
    
    if (action.includes('CREATE')) return `Created ${entity}${entityId}`;
    if (action.includes('UPDATE')) return `Updated ${entity}${entityId}`;
    if (action.includes('DELETE')) return `Deleted ${entity}${entityId}`;
    if (action.includes('LOGIN')) return `Successful login`;
    
    return `${action} on ${entity}${entityId}`;
  }
}
