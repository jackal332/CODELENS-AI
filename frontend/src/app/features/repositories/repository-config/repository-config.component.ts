import { Component, HostListener, OnInit, inject } from '@angular/core';
import { FormArray, FormBuilder, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSliderModule } from '@angular/material/slider';
import { MatSlideToggleModule } from '@angular/material/slide-toggle';
import { MatButtonModule } from '@angular/material/button';
import { MatCheckboxModule } from '@angular/material/checkbox';
import { ToastrService } from 'ngx-toastr';
import { RepositoryService } from '../../../core/services/repository.service';
import { CanComponentDeactivate } from '../../../core/guards/unsaved-changes.guard';
import { GateBadgeComponent } from '../../../shared/components/gate-badge/gate-badge.component';
import { SkeletonLoaderComponent } from '../../../shared/components/skeleton-loader/skeleton-loader.component';
import { SecurityBannerComponent, BannerStat } from '../../../shared/components/security-banner/security-banner.component';
import { thresholdRangeValidator, globPatternValidator } from '../../../shared/validators/threshold.validators';
import { Repository } from '../../../core/models';

@Component({
  selector: 'app-repository-config',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    FormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatSliderModule,
    MatSlideToggleModule,
    MatButtonModule,
    MatCheckboxModule,
    GateBadgeComponent,
    SkeletonLoaderComponent,
    SecurityBannerComponent,
  ],
  templateUrl: './repository-config.component.html',
  styleUrl: './repository-config.component.scss',
})
export class RepositoryConfigComponent implements OnInit, CanComponentDeactivate {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly repos = inject(RepositoryService);
  private readonly toastr = inject(ToastrService);

  loading = true;
  saving = false;
  repo?: Repository;
  sampleScore = 72;
  defaults = { passThreshold: 80, blockThreshold: 50 };

  bannerStats: BannerStat[] = [
    { icon: 'tune', label: 'Quality Gates' },
    { icon: 'security', label: 'Security Rules' },
    { icon: 'build', label: 'Analysis Tools' },
  ];

  readonly form = this.fb.nonNullable.group(
    {
      passThreshold: [80, [Validators.required, Validators.min(0), Validators.max(100)]],
      blockThreshold: [50, [Validators.required, Validators.min(0), Validators.max(100)]],
      blockOnCritical: [true],
      aiReviewEnabled: [true],
      eslint: [true],
      checkstyle: [true],
      spotbugs: [true],
      semgrep: [true],
      excludedPaths: this.fb.nonNullable.array([
        this.fb.nonNullable.control('', globPatternValidator()),
      ]),
    },
    { validators: thresholdRangeValidator() }
  );

  get excludedPaths(): FormArray {
    return this.form.controls.excludedPaths;
  }

  get previewGate(): string {
    const pass = this.form.controls.passThreshold.value;
    const block = this.form.controls.blockThreshold.value;
    if (this.sampleScore >= pass) return 'PASS';
    if (this.sampleScore >= block) return 'WARN';
    return 'BLOCK';
  }

  get matchedPreview(): string[] {
    const patterns = this.excludedPaths.controls
      .map((c) => c.value.trim())
      .filter(Boolean);
    const samples = [
      'src/main/java/App.java',
      'node_modules/lodash/index.js',
      'dist/bundle.js',
      'docs/README.md',
      'vendor/lib.go',
    ];
    return samples.filter((file) =>
      patterns.some((p) => {
        const re = new RegExp(
          '^' + p.replace(/\./g, '\\.').replace(/\*\*/g, '.*').replace(/\*/g, '[^/]*') + '$'
        );
        return re.test(file);
      })
    );
  }

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.repos.get(id).subscribe({
      next: (repo) => {
        this.repo = repo;
        if (repo) {
          const cfg = (repo.analysisConfig || {}) as Record<string, boolean>;
          this.form.patchValue({
            passThreshold: repo.passThreshold,
            blockThreshold: repo.blockThreshold,
            aiReviewEnabled: repo.aiReviewEnabled,
            eslint: cfg['eslint'] !== false,
            checkstyle: cfg['checkstyle'] !== false,
            spotbugs: cfg['spotbugs'] !== false,
            semgrep: cfg['semgrep'] !== false,
          });
          this.excludedPaths.clear();
          (repo.excludedPaths?.length ? repo.excludedPaths : ['']).forEach((p) =>
            this.excludedPaths.push(this.fb.nonNullable.control(p, globPatternValidator()))
          );
          this.form.markAsPristine();
        }
        this.loading = false;
      },
      error: () => (this.loading = false),
    });
  }

  addPath(): void {
    this.excludedPaths.push(this.fb.nonNullable.control('', globPatternValidator()));
  }

  removePath(i: number): void {
    this.excludedPaths.removeAt(i);
  }

  save(): void {
    if (!this.repo || this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    this.saving = true;
    const v = this.form.getRawValue();
    this.repos
      .update(this.repo.id, {
        passThreshold: v.passThreshold,
        blockThreshold: v.blockThreshold,
        aiReviewEnabled: v.aiReviewEnabled,
        staticAnalysisEnabled: v.eslint || v.checkstyle || v.spotbugs || v.semgrep,
        excludedPaths: v.excludedPaths.filter(Boolean),
        analysisConfig: {
          eslint: v.eslint,
          checkstyle: v.checkstyle,
          spotbugs: v.spotbugs,
          semgrep: v.semgrep,
          blockOnCritical: v.blockOnCritical,
        },
      })
      .subscribe({
        next: () => {
          this.toastr.success('Configuration saved');
          this.form.markAsPristine();
          this.saving = false;
        },
        error: () => (this.saving = false),
      });
  }

  resetDefaults(): void {
    this.form.patchValue({
      passThreshold: this.defaults.passThreshold,
      blockThreshold: this.defaults.blockThreshold,
      blockOnCritical: true,
      aiReviewEnabled: true,
      eslint: true,
      checkstyle: true,
      spotbugs: true,
      semgrep: true,
    });
    this.form.markAsDirty();
  }

  canDeactivate(): boolean {
    if (!this.form.dirty) return true;
    return confirm('You have unsaved changes. Leave this page anyway?');
  }

  @HostListener('window:beforeunload', ['$event'])
  onBeforeUnload(event: BeforeUnloadEvent): void {
    if (this.form.dirty) {
      event.preventDefault();
      event.returnValue = '';
    }
  }

  refresh(): void {
    const id = this.route.snapshot.paramMap.get('id')!;
    this.ngOnInit();
  }
}
