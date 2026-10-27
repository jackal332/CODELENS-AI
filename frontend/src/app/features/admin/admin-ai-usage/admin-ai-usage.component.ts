import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatTableModule } from '@angular/material/table';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { DatePipe, DecimalPipe, PercentPipe, TitleCasePipe } from '@angular/common';
import { ToastrService } from 'ngx-toastr';
import { WorkspaceService } from '../../../core/services/workspace.service';

interface AiUsageData {
  tokensThisMonth: number;
  costThisMonth: number;
  budget: number;
  circuitBreakerState: 'closed' | 'open' | 'half-open';
  promptVersion: string;
  classifierVersion: string;
  dailyUsage: { date: string; cost: number }[];
  byRepository: { repositoryName: string; tokens: number; cost: number }[];
}

@Component({
  selector: 'app-admin-ai-usage',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatButtonModule,
    MatIconModule,
    MatFormFieldModule,
    MatInputModule,
    MatTableModule,
    MatProgressBarModule,
    BaseChartDirective,
    DatePipe,
    DecimalPipe,
    PercentPipe,
    TitleCasePipe,
  ],
  template: `
    <div class="admin-ai">
      <div class="page-head">
        <div>
          <h1>AI usage &amp; budget</h1>
          <p class="muted">Monitor token consumption, costs, and configure your monthly budget.</p>
        </div>
      </div>

      @if (loading) {
        <p class="muted">Loading…</p>
      } @else if (data) {
        <!-- KPI cards -->
        <div class="cards">
          <div class="card">
            <mat-icon>token</mat-icon>
            <div>
              <p class="card-val">{{ data.tokensThisMonth | number }}</p>
              <p class="card-label muted">Tokens this month</p>
            </div>
          </div>
          <div class="card">
            <mat-icon>attach_money</mat-icon>
            <div>
              <p class="card-val"><span class="currency">$</span>{{ data.costThisMonth.toFixed(2) }}</p>
              <p class="card-label muted">Cost this month</p>
            </div>
          </div>
          <div class="card">
            <mat-icon>memory</mat-icon>
            <div>
              <p class="card-val">{{ data.promptVersion }}</p>
              <p class="card-label muted">Prompt version</p>
            </div>
          </div>
          <div class="card" [attr.data-state]="data.circuitBreakerState">
            <mat-icon>electric_bolt</mat-icon>
            <div>
              <p class="card-val">{{ data.circuitBreakerState | titlecase }}</p>
              <p class="card-label muted">Circuit breaker</p>
            </div>
          </div>
        </div>

        <!-- Budget -->
        <div class="panel">
          <h2>Monthly budget</h2>
          <div class="budget-row">
            <span><span class="currency">$</span>{{ data.costThisMonth.toFixed(2) }} / <span class="currency">$</span>{{ data.budget.toFixed(2) }}</span>
            <span class="muted">{{ (data.costThisMonth / data.budget) | percent:'1.0-0' }} used</span>
          </div>
          <mat-progress-bar
            mode="determinate"
            [value]="(data.costThisMonth / data.budget) * 100"
            [color]="(data.costThisMonth / data.budget) > 0.9 ? 'warn' : 'primary'"
          />
          <div class="budget-marks">
            <span class="mark" style="left: 80%">80%</span>
            <span class="mark" style="left: 90%">90%</span>
          </div>

          @if (!editBudget) {
            <button mat-stroked-button (click)="editBudget = true">
              <mat-icon>edit</mat-icon> Edit budget
            </button>
          } @else {
            <form [formGroup]="budgetForm" (ngSubmit)="saveBudget()" class="budget-form">
              <mat-form-field appearance="outline">
                <mat-label>Monthly budget ($)</mat-label>
                <input matInput type="number" formControlName="budget" min="1" />
              </mat-form-field>
              <button mat-flat-button color="primary" type="submit" [disabled]="budgetForm.invalid || savingBudget">Save</button>
              <button mat-button type="button" (click)="editBudget = false">Cancel</button>
            </form>
          }
        </div>

        <!-- Daily usage chart -->
        <div class="panel">
          <h2>Daily usage (cost)</h2>
          <canvas baseChart [data]="chartData" [options]="chartOptions" type="bar"></canvas>
        </div>

        <!-- Per-repository table -->
        <div class="panel">
          <h2>Usage by repository</h2>
          <table mat-table [dataSource]="data.byRepository" class="full">
            <ng-container matColumnDef="repo">
              <th mat-header-cell *matHeaderCellDef>Repository</th>
              <td mat-cell *matCellDef="let r"><strong>{{ r.repositoryName }}</strong></td>
            </ng-container>
            <ng-container matColumnDef="tokens">
              <th mat-header-cell *matHeaderCellDef>Tokens</th>
              <td mat-cell *matCellDef="let r">{{ r.tokens | number }}</td>
            </ng-container>
            <ng-container matColumnDef="cost">
              <th mat-header-cell *matHeaderCellDef>Cost ($)</th>
              <td mat-cell *matCellDef="let r">{{ r.cost.toFixed(4) }}</td>
            </ng-container>
            <tr mat-header-row *matHeaderRowDef="repoCols"></tr>
            <tr mat-row *matRowDef="let r; columns: repoCols"></tr>
          </table>
        </div>
      }
    </div>
  `,
  styles: [`
    .admin-ai { display: grid; gap: 1.25rem; }
    .page-head h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .cards { display: grid; grid-template-columns: repeat(auto-fill, minmax(180px, 1fr)); gap: 0.75rem; }
    .card { display: flex; align-items: center; gap: 0.75rem; padding: 1rem; background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 10px; }
    .card mat-icon { font-size: 1.75rem; height: 1.75rem; width: 1.75rem; color: var(--cl-primary); }
    .card[data-state="open"] mat-icon { color: #dc2626; }
    .card[data-state="half-open"] mat-icon { color: #f59e0b; }
    .card-val { font-size: 1.25rem; font-weight: 700; margin: 0; }
    .card-label { font-size: 0.8rem; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 0.75rem; }
    h2 { font-family: var(--cl-display); margin: 0; font-size: 1.1rem; }
    .budget-row { display: flex; justify-content: space-between; align-items: center; font-size: 0.9rem; }
    .budget-marks { position: relative; height: 1rem; }
    .mark { position: absolute; transform: translateX(-50%); font-size: 0.75rem; color: var(--cl-muted); }
    .budget-form { display: flex; gap: 0.75rem; align-items: flex-end; flex-wrap: wrap; }
    .full { width: 100%; }
    .currency { margin-right: 0.1rem; }
  `],
})
export class AdminAiUsageComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly workspace = inject(WorkspaceService);
  private readonly toastr = inject(ToastrService);

  loading = true;
  data: AiUsageData | null = null;
  editBudget = false;
  savingBudget = false;
  repoCols = ['repo', 'tokens', 'cost'];

  chartData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    plugins: { legend: { display: false } },
    scales: { y: { beginAtZero: true, ticks: { callback: (v) => `$${v}` } } },
  };

  readonly budgetForm = this.fb.nonNullable.group({
    budget: [100, Validators.min(1)],
  });

  ngOnInit(): void {
    this.workspace.getAiUsage?.().subscribe({
      next: (d) => {
        this.loading = false;
        this.data = d;
        if (d) {
          this.budgetForm.setValue({ budget: d.budget });
          this.chartData = {
            labels: d.dailyUsage.map(u => u.date),
            datasets: [{ data: d.dailyUsage.map(u => u.cost), label: 'Daily cost ($)', backgroundColor: '#6366f1' }],
          };
        }
      },
      error: () => (this.loading = false),
    });
  }

  saveBudget(): void {
    this.savingBudget = true;
    const { budget } = this.budgetForm.getRawValue();
    this.workspace.setAiBudget?.(budget).subscribe({
      next: () => {
        this.savingBudget = false;
        this.editBudget = false;
        if (this.data) this.data.budget = budget;
        this.toastr.success('Budget updated');
      },
      error: (err) => {
        this.savingBudget = false;
        this.toastr.error(err?.error?.error || 'Could not update budget');
      },
    });
  }
}
