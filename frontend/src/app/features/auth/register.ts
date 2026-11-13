import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators, ValidatorFn } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { finalize } from 'rxjs';
import { Auth } from '../../core/auth/auth';
import { Sesso } from '../../core/auth/auth.models';
import { ApiFailure, apiFailure } from '../../core/http/api-error';
import { Preferences } from '../../core/preferences';
import { ApiFeedback } from '../../shared/ui/api-feedback';

export const pastDate: ValidatorFn = (control) => {
  const value: unknown = control.value;
  if (!value) return null;
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return { pastDate: true };
  const date = new Date(`${value}T00:00:00`);
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  const valid =
    !Number.isNaN(date.getTime()) &&
    date < now &&
    date.getFullYear() === Number(value.slice(0, 4)) &&
    date.getMonth() + 1 === Number(value.slice(5, 7)) &&
    date.getDate() === Number(value.slice(8, 10));
  return valid ? null : { pastDate: true };
};

const passwordsMatch: ValidatorFn = (control) =>
  control.get('password')?.value === control.get('confirmPassword')?.value
    ? null
    : { mismatch: true };
const notBlank: ValidatorFn = (control) =>
  typeof control.value === 'string' && !control.value.trim() ? { required: true } : null;

@Component({
  imports: [ReactiveFormsModule, RouterLink, ApiFeedback],
  host: { class: 'register-page' },
  template: `
    <section class="auth-section container">
      <div class="auth-intro">
        <p class="eyebrow">CALISTEO / {{ p.t('createAccount') }}</p>
        <h1>{{ p.t('registerTitle') }}</h1>
        <p class="lead">{{ p.t('registerText') }}</p>
        <div class="intro-lines" aria-hidden="true"><span></span><span></span><span></span></div>
      </div>
      <div class="panel auth-panel">
        <h2>{{ p.t('createAccount') }}</h2>
        <app-api-feedback [failure]="failure()" />
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate [attr.aria-busy]="busy()">
          <div class="two-grid form-grid">
            @for (name of names; track name) {
              <div class="field">
                <label [for]="name">{{ p.t(name) }}</label>
                <input
                  [id]="name"
                  [formControlName]="name"
                  [autocomplete]="name === 'nome' ? 'given-name' : 'family-name'"
                  maxlength="100"
                  [attr.aria-invalid]="invalid(name)"
                  [attr.aria-describedby]="name + '-error'"
                />
                <span [id]="name + '-error'" class="field-error">
                  @if (invalid(name)) {
                    {{ p.t('required') }}
                  }
                </span>
              </div>
            }
          </div>
          <div class="two-grid form-grid">
            <div class="field">
              <label for="dataNascita">{{ p.t('dataNascita') }}</label>
              <input
                id="dataNascita"
                type="date"
                formControlName="dataNascita"
                autocomplete="bday"
                [attr.aria-invalid]="invalid('dataNascita')"
                aria-describedby="birth-error"
              />
              <span id="birth-error" class="field-error">
                @if (invalid('dataNascita')) {
                  {{ p.t('pastDate') }}
                }
              </span>
            </div>
            <div class="field">
              <label for="sesso">{{ p.t('sesso') }}</label>
              <select
                id="sesso"
                formControlName="sesso"
                [attr.aria-invalid]="invalid('sesso')"
                aria-describedby="sex-error"
              >
                <option value="">{{ p.t('choose') }}</option>
                @for (sex of sexes; track sex) {
                  <option [value]="sex">{{ p.t(sex) }}</option>
                }
              </select>
              <span id="sex-error" class="field-error">
                @if (invalid('sesso')) {
                  {{ p.t('required') }}
                }
              </span>
            </div>
          </div>
          <div class="field">
            <label for="email">{{ p.t('email') }}</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
              maxlength="254"
              [attr.aria-invalid]="invalid('email')"
              aria-describedby="email-error"
            />
            <span id="email-error" class="field-error">
              @if (invalid('email')) {
                {{ p.t('invalidEmail') }}
              }
            </span>
          </div>
          <div class="register-passwords">
            <div class="field">
              <label for="password">{{ p.t('password') }}</label>
              <div class="password-input">
                <input
                  id="password"
                  [type]="showPassword() ? 'text' : 'password'"
                  formControlName="password"
                  autocomplete="new-password"
                  maxlength="72"
                  [attr.aria-invalid]="invalid('password')"
                  aria-describedby="password-hint password-error"
                />
                <button
                  type="button"
                  class="reveal"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="p.t(showPassword() ? 'hide' : 'show')"
                  [attr.aria-pressed]="showPassword()"
                >
                  <span>{{ p.t(showPassword() ? 'hide' : 'show') }}</span>
                  <svg viewBox="0 0 24 24" aria-hidden="true">
                    <path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6Z" />
                    <circle cx="12" cy="12" r="3" />
                  </svg>
                </button>
              </div>
              <span id="password-error" class="field-error">
                @if (invalid('password')) {
                  {{ p.t('passwordLength') }}
                }
              </span>
            </div>
            <div class="field">
              <label for="confirmPassword">{{ p.t('confirmPassword') }}</label>
              <input
                id="confirmPassword"
                type="password"
                formControlName="confirmPassword"
                autocomplete="new-password"
                maxlength="72"
                [attr.aria-invalid]="
                  form.controls.confirmPassword.touched &&
                  (form.hasError('mismatch') || invalid('confirmPassword'))
                "
                aria-describedby="confirm-error"
              />
              <span id="confirm-error" class="field-error">
                @if (form.controls.confirmPassword.touched && form.hasError('mismatch')) {
                  {{ p.t('mismatch') }}
                } @else if (invalid('confirmPassword')) {
                  {{ p.t('required') }}
                }
              </span>
            </div>
            <small id="password-hint">{{ p.t('passwordHint') }}</small>
          </div>
          <button type="submit" class="button full" [disabled]="busy()">
            {{ p.t(busy() ? 'sending' : 'submitRegister') }} <span aria-hidden="true">↗</span>
          </button>
        </form>
        <p class="form-footer">
          {{ p.t('hasAccount') }} <a routerLink="/login">{{ p.t('login') }}</a>
        </p>
      </div>
    </section>
  `,
})
export class Register {
  readonly p = inject(Preferences);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  readonly names = ['nome', 'cognome'] as const;
  readonly sexes: Sesso[] = ['MASCHIO', 'FEMMINA', 'ALTRO'];
  readonly form = inject(FormBuilder).nonNullable.group(
    {
      nome: ['', [Validators.required, notBlank, Validators.maxLength(100)]],
      cognome: ['', [Validators.required, notBlank, Validators.maxLength(100)]],
      dataNascita: ['', [Validators.required, pastDate]],
      sesso: ['' as Sesso | '', Validators.required],
      email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
      password: [
        '',
        [Validators.required, notBlank, Validators.minLength(8), Validators.maxLength(72)],
      ],
      confirmPassword: ['', Validators.required],
    },
    { validators: passwordsMatch },
  );
  readonly busy = signal(false);
  readonly showPassword = signal(false);
  readonly failure = signal<ApiFailure | null>(null);

  invalid(name: keyof typeof this.form.controls): boolean {
    const control = this.form.controls[name];
    return control.touched && control.invalid;
  }

  submit(): void {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    const { confirmPassword, ...request } = this.form.getRawValue();
    if (this.form.invalid || !request.sesso) return;
    this.failure.set(null);
    this.busy.set(true);
    this.auth
      .register({ ...request, sesso: request.sesso })
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigate(['/login'], { queryParams: { registered: '1' } });
        },
        error: (error: unknown) => this.failure.set(apiFailure(error, 'registration')),
      });
  }
}
