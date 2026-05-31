import { ChangeDetectionStrategy, Component, computed, input, output, forwardRef } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

@Component({
  selector: 'app-input',
  standalone: true,
  imports: [],
  templateUrl: './input.component.html',
  styleUrl: './input.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => InputComponent),
      multi: true
    }
  ]
})
export class InputComponent implements ControlValueAccessor {
  type = input<'text' | 'email' | 'password' | 'number'>('text');
  placeholder = input('');
  label = input('');
  error = input('');
  disabled = input(false);
  fullWidth = input(false);
  valueChange = output<string>();

  private _value = '';
  _disabled = false;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  get value(): string {
    return this._value;
  }

  set value(value: string) {
    this._value = value;
    this.onChange(value);
    this.valueChange.emit(value);
  }

  writeValue(value: string): void {
    this._value = value || '';
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this._disabled = isDisabled;
  }

  onInput(event: Event): void {
    const value = (event.target as HTMLInputElement).value;
    this.value = value;
  }

  onBlur(): void {
    this.onTouched();
  }

  readonly inputClasses = computed(() => {
    const classes = ['input'];
    if (this.error()) {
      classes.push('error');
    }
    if (this.fullWidth()) {
      classes.push('full-width');
    }
    if (this._disabled) {
      classes.push('disabled');
    }
    return classes.join(' ');
  });
}
