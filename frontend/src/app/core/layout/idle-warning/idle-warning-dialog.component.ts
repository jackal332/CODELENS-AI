import { Component, Inject, OnDestroy, OnInit } from '@angular/core';
import { MAT_DIALOG_DATA, MatDialogModule, MatDialogRef } from '@angular/material/dialog';
import { MatButtonModule } from '@angular/material/button';

@Component({
  selector: 'app-idle-warning-dialog',
  standalone: true,
  imports: [MatDialogModule, MatButtonModule],
  template: `
    <h2 mat-dialog-title i18n>Still there?</h2>
    <mat-dialog-content>
      <p i18n>
        Your session will expire in {{ seconds }} seconds due to inactivity.
      </p>
    </mat-dialog-content>
    <mat-dialog-actions align="end">
      <button mat-flat-button color="primary" (click)="stay()" i18n>Stay signed in</button>
    </mat-dialog-actions>
  `,
})
export class IdleWarningDialogComponent implements OnInit, OnDestroy {
  seconds: number;
  private timer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly ref: MatDialogRef<IdleWarningDialogComponent, boolean>,
    @Inject(MAT_DIALOG_DATA) data: { countdownSeconds: number }
  ) {
    this.seconds = data.countdownSeconds;
  }

  ngOnInit(): void {
    this.timer = setInterval(() => {
      this.seconds -= 1;
      if (this.seconds <= 0) {
        this.ref.close(false);
      }
    }, 1000);
  }

  ngOnDestroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
    }
  }

  stay(): void {
    this.ref.close(true);
  }
}
