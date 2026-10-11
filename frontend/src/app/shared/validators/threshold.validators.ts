import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

/** Ensures block threshold is strictly less than pass threshold. */
export function thresholdRangeValidator(
  blockKey = 'blockThreshold',
  passKey = 'passThreshold'
): ValidatorFn {
  return (group: AbstractControl): ValidationErrors | null => {
    const block = group.get(blockKey)?.value;
    const pass = group.get(passKey)?.value;
    if (block == null || pass == null) {
      return null;
    }
    if (Number(block) >= Number(pass)) {
      return { thresholdOrder: true };
    }
    return null;
  };
}

export function globPatternValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const value = String(control.value ?? '').trim();
    if (!value) {
      return null;
    }
    if (value.includes('**/**') || value.startsWith('/') === false && !/^[\w*./\-?[\]{}]+$/.test(value)) {
      // Allow common glob characters; flag clearly invalid patterns.
      if (/[<>"|]/.test(value)) {
        return { invalidGlob: true };
      }
    }
    if (/[<>"|]/.test(value)) {
      return { invalidGlob: true };
    }
    return null;
  };
}
