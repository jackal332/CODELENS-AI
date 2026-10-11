import { FormControl, FormGroup } from '@angular/forms';
import { globPatternValidator, thresholdRangeValidator } from './threshold.validators';

describe('thresholdRangeValidator', () => {
  it('flags block >= pass', () => {
    const group = new FormGroup(
      {
        blockThreshold: new FormControl(80),
        passThreshold: new FormControl(80),
      },
      { validators: thresholdRangeValidator() }
    );
    expect(group.errors).toEqual({ thresholdOrder: true });
  });

  it('accepts block < pass', () => {
    const group = new FormGroup(
      {
        blockThreshold: new FormControl(50),
        passThreshold: new FormControl(80),
      },
      { validators: thresholdRangeValidator() }
    );
    expect(group.errors).toBeNull();
  });
});

describe('globPatternValidator', () => {
  it('rejects angle brackets', () => {
    const control = new FormControl('**/<script>/**', { validators: [globPatternValidator()] });
    expect(control.errors).toEqual({ invalidGlob: true });
  });
});
