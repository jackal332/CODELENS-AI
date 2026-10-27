import { Component, inject } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatButtonModule } from '@angular/material/button';
import { MatRadioModule } from '@angular/material/radio';
import { MatIconModule } from '@angular/material/icon';
import { RepositoryService } from '../../../core/services/repository.service';
import { ToastrService } from 'ngx-toastr';

@Component({
  selector: 'app-repository-connect',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    RouterLink,
    MatFormFieldModule,
    MatInputModule,
    MatButtonModule,
    MatRadioModule,
    MatIconModule,
  ],
  templateUrl: './repository-connect.component.html',
  styleUrl: './repository-connect.component.scss',
})
export class RepositoryConnectComponent {
  private readonly fb = inject(FormBuilder);
  private readonly repos = inject(RepositoryService);
  private readonly router = inject(Router);
  private readonly toastr = inject(ToastrService);

  webhookSecret = '';
  saving = false;

  readonly providerForm = this.fb.nonNullable.group({
    provider: ['github', Validators.required],
  });

  readonly methodForm = this.fb.nonNullable.group({
    method: ['pat', Validators.required],
  });

  readonly repoForm = this.fb.nonNullable.group({
    fullName: ['', [Validators.required, Validators.pattern(/^[\w.-]+\/[\w.-]+$/)]],
    htmlUrl: [''],
    accessToken: [''],
  });

  useOAuth(): void {
    const fullName = this.repoForm.controls.fullName.value;
    if (!fullName) {
      this.repoForm.controls.fullName.markAsTouched();
      return;
    }
    const provider = this.providerForm.value.provider as 'github' | 'gitlab';
    window.location.href = this.repos.oauthAuthorizeUrl(provider, fullName);
  }

  connect(): void {
    if (this.repoForm.invalid) {
      this.repoForm.markAllAsTouched();
      return;
    }
    this.saving = true;
    const value = this.repoForm.getRawValue();
    const provider = this.providerForm.value.provider as 'github' | 'gitlab';
    this.repos
      .connect({
        fullName: value.fullName,
        htmlUrl: value.htmlUrl || `https://${provider === 'gitlab' ? 'gitlab.com' : 'github.com'}/${value.fullName}`,
        accessToken: value.accessToken || undefined,
      })
      .subscribe({
        next: (res) => {
          this.webhookSecret = res.webhookSecret;
          this.toastr.success('Repository connected');
          this.saving = false;
        },
        error: () => (this.saving = false),
      });
  }

  finish(): void {
    void this.router.navigate(['/repositories']);
  }
}
