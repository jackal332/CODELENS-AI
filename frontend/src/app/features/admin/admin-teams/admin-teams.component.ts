import { Component, OnInit, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatTableModule } from '@angular/material/table';
import { MatExpansionModule } from '@angular/material/expansion';
import { ToastrService } from 'ngx-toastr';
import { TeamService } from '../../../core/services/team.service';
import { Team } from '../../../core/models';

@Component({
  selector: 'app-admin-teams',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatIconModule,
    MatTableModule,
    MatExpansionModule,
  ],
  template: `
    <div class="admin-teams">
      <div class="page-head">
        <div>
          <h1>Teams</h1>
          <p class="muted">Create and manage teams for your organization.</p>
        </div>
      </div>

      <div class="panel">
        <h2>Create team</h2>
        <form [formGroup]="createForm" (ngSubmit)="createTeam()" class="create-row">
          <mat-form-field appearance="outline" class="grow">
            <mat-label>Team name</mat-label>
            <input matInput formControlName="name" placeholder="e.g. Backend Platform" />
          </mat-form-field>
          <mat-form-field appearance="outline" class="grow">
            <mat-label>Description (optional)</mat-label>
            <input matInput formControlName="description" />
          </mat-form-field>
          <button mat-flat-button color="primary" type="submit" [disabled]="createForm.invalid || creating">
            <mat-icon>add</mat-icon>
            Create
          </button>
        </form>
      </div>

      <div class="panel">
        <h2>Teams</h2>
        @if (loading) {
          <p class="muted">Loading teams…</p>
        } @else if (teams.length === 0) {
          <p class="muted">No teams yet. Create one above.</p>
        } @else {
          <mat-accordion>
            @for (team of teams; track team.id) {
              <mat-expansion-panel>
                <mat-expansion-panel-header>
                  <mat-panel-title>{{ team.name }}</mat-panel-title>
                  <mat-panel-description>{{ team.description || '' }}</mat-panel-description>
                </mat-expansion-panel-header>

                <div class="team-actions">
                  @if (editingId === team.id) {
                    <form [formGroup]="editForm" (ngSubmit)="saveEdit(team)" class="create-row">
                      <mat-form-field appearance="outline" class="grow">
                        <mat-label>Name</mat-label>
                        <input matInput formControlName="name" />
                      </mat-form-field>
                      <button mat-flat-button color="primary" type="submit" [disabled]="editForm.invalid">Save</button>
                      <button mat-button type="button" (click)="editingId = ''">Cancel</button>
                    </form>
                  } @else {
                    <button mat-button (click)="startEdit(team)">
                      <mat-icon>edit</mat-icon> Rename
                    </button>
                    <button mat-button color="warn" (click)="deleteTeam(team)">
                      <mat-icon>delete</mat-icon> Delete
                    </button>
                  }
                </div>
              </mat-expansion-panel>
            }
          </mat-accordion>
        }
      </div>
    </div>
  `,
  styles: [`
    .admin-teams { display: grid; gap: 1.25rem; }
    .page-head { display: flex; justify-content: space-between; align-items: flex-start; flex-wrap: wrap; gap: 0.75rem; }
    h1 { font-family: var(--cl-display); margin: 0; font-size: 1.4rem; }
    h2 { font-family: var(--cl-display); margin: 0 0 0.75rem; font-size: 1.1rem; }
    .muted { color: var(--cl-muted); margin: 0; font-size: 0.875rem; }
    .panel { background: var(--cl-surface); border: 1px solid var(--cl-border); border-radius: 12px; padding: 1.5rem; display: grid; gap: 0.75rem; }
    .create-row { display: flex; flex-wrap: wrap; gap: 0.75rem; align-items: flex-end; }
    .grow { flex: 1; min-width: 180px; }
    .team-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; padding-top: 0.5rem; }
  `],
})
export class AdminTeamsComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly teamService = inject(TeamService);
  private readonly toastr = inject(ToastrService);

  teams: Team[] = [];
  loading = true;
  creating = false;
  editingId = '';

  readonly createForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
    description: [''],
  });

  readonly editForm = this.fb.nonNullable.group({
    name: ['', Validators.required],
  });

  ngOnInit(): void {
    this.loadTeams();
  }

  loadTeams(): void {
    this.teamService.list().subscribe({
      next: (t) => { this.teams = t; this.loading = false; },
      error: () => (this.loading = false),
    });
  }

  createTeam(): void {
    this.creating = true;
    const { name, description } = this.createForm.getRawValue();
    this.teamService.create({ name, description }).subscribe({
      next: () => {
        this.creating = false;
        this.createForm.reset({ name: '', description: '' });
        this.toastr.success(`Team "${name}" created`);
        this.loadTeams();
      },
      error: (err) => {
        this.creating = false;
        this.toastr.error(err?.error?.error || 'Could not create team');
      },
    });
  }

  startEdit(team: Team): void {
    this.editingId = team.id;
    this.editForm.setValue({ name: team.name });
  }

  saveEdit(team: Team): void {
    this.teamService.update(team.id, this.editForm.getRawValue()).subscribe({
      next: () => {
        this.editingId = '';
        this.toastr.success('Team updated');
        this.loadTeams();
      },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not update team'),
    });
  }

  deleteTeam(team: Team): void {
    if (!confirm(`Delete team "${team.name}"? Teams with repositories cannot be deleted.`)) return;
    this.teamService.delete(team.id).subscribe({
      next: () => { this.toastr.success('Team deleted'); this.loadTeams(); },
      error: (err) => this.toastr.error(err?.error?.error || 'Could not delete team. Check it has no repositories.'),
    });
  }
}
