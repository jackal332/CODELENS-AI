import { Component, OnInit, inject } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatIconModule } from '@angular/material/icon';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { RepositoryService } from '../../../core/services/repository.service';
import { AuthService } from '../../../core/services/auth.service';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { EmptyStateComponent } from '../../../shared/components/empty-state/empty-state.component';
import { ConfirmDialogComponent } from '../../../shared/components/confirm-dialog/confirm-dialog.component';
import { DatePipe } from '@angular/common';
import { Repository } from '../../../core/models';
import { combineLatest, startWith } from 'rxjs';
import { map } from 'rxjs/operators';

@Component({
  selector: 'app-repository-list',
  standalone: true,
  imports: [
    ReactiveFormsModule, RouterLink, MatButtonModule, MatIconModule, MatFormFieldModule, MatInputModule,
    MatSelectModule, MatTableModule, MatDialogModule, SkeletonLoaderComponent, EmptyStateComponent, DatePipe,
  ],
  templateUrl: './repository-list.component.html',
  styleUrl: './repository-list.component.scss',
})
export class RepositoryListComponent implements OnInit {
  private readonly reposApi = inject(RepositoryService);
  private readonly dialog = inject(MatDialog);
  readonly auth = inject(AuthService);

  loading = true;
  all: Repository[] = [];
  filtered: Repository[] = [];
  search = new FormControl('', { nonNullable: true });
  status = new FormControl('all', { nonNullable: true });
  columns = ['fullName', 'webhookStatus', 'aiReviewEnabled', 'qualityScore', 'lastReviewAt', 'actions'];

  ngOnInit(): void {
    this.reposApi.list().subscribe({
      next: (repos) => {
        this.all = repos;
        this.loading = false;
        this.applyFilters();
      },
      error: () => (this.loading = false),
    });
    combineLatest([
      this.search.valueChanges.pipe(startWith('')),
      this.status.valueChanges.pipe(startWith('all')),
    ]).subscribe(() => this.applyFilters());
  }

  applyFilters(): void {
    const q = this.search.value.toLowerCase();
    const st = this.status.value;
    this.filtered = this.all.filter((r) => {
      const matchesQ = !q || r.fullName.toLowerCase().includes(q);
      const matchesS =
        st === 'all' ||
        (st === 'active' && r.connected) ||
        (st === 'pending' && !r.connected) ||
        r.webhookStatus === st;
      return matchesQ && matchesS;
    });
  }

  retry(repo: Repository): void {
    this.reposApi.update(repo.id, {}).subscribe({
      next: () => this.ngOnInit(),
    });
  }

  disconnect(repo: Repository): void {
    const ref = this.dialog.open(ConfirmDialogComponent, {
      data: {
        title: 'Disconnect repository',
        message:
          `Disconnect ${repo.fullName}? Historical reviews are retained, but new webhooks stop and the access token is cleared.`,
        confirmLabel: 'Disconnect',
        danger: true,
      },
    });
    ref.afterClosed().subscribe((ok) => {
      if (!ok) return;
      this.reposApi.disconnect(repo.id).subscribe({ next: () => this.ngOnInit() });
    });
  }
}
