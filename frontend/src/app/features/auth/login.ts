import { Component, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DestroyRef } from '@angular/core';
import { finalize } from 'rxjs';
import { Auth } from '../../core/auth/auth';
import { ApiFailure, apiFailure } from '../../core/http/api-error';
import { Preferences } from '../../core/preferences';
import { ApiFeedback } from '../../shared/ui/api-feedback';

@Component({
  imports: [ReactiveFormsModule, RouterLink, ApiFeedback],
  host: { class: 'login-page' },
  template: `
    <section class="auth-section container">
      <div class="auth-intro">
        <p class="eyebrow">CALISTEO / {{ p.t('login') }}</p>
        <h1>{{ p.t('welcome') }}</h1>
        <p class="lead">{{ p.t('heroNote') }}</p>
        <div class="intro-lines" aria-hidden="true"><span></span><span></span><span></span></div>
      </div>
      <div class="panel auth-panel">
        <h2>{{ p.t('loginText') }}</h2>
        @if (registered && !failure()) {
          <p class="notice" role="status">{{ p.t('registered') }}</p>
        }
        @if (expired && !failure()) {
          <p class="notice" role="status">{{ p.t('expired') }}</p>
        }
        <app-api-feedback [failure]="failure()" />
        <form [formGroup]="form" (ngSubmit)="submit()" novalidate [attr.aria-busy]="busy()">
          <div class="field">
            <label for="email">{{ p.t('email') }}</label>
            <input
              id="email"
              type="email"
              formControlName="email"
              autocomplete="username"
              maxlength="254"
              [attr.aria-invalid]="form.controls.email.touched && form.controls.email.invalid"
              aria-describedby="email-error"
            />
            <span id="email-error" class="field-error">
              @if (form.controls.email.touched && form.controls.email.invalid) {
                {{ p.t('invalidEmail') }}
              }
            </span>
          </div>
          <div class="field">
            <label for="password">{{ p.t('password') }}</label>
            <div class="password-input">
              <input
                id="password"
                [type]="showPassword() ? 'text' : 'password'"
                formControlName="password"
                autocomplete="current-password"
                [attr.aria-invalid]="
                  form.controls.password.touched && form.controls.password.invalid
                "
                aria-describedby="password-error"
              />
              <button
                type="button"
                class="reveal"
                (click)="showPassword.set(!showPassword())"
                [attr.aria-label]="p.t(showPassword() ? 'hide' : 'show')"
                [attr.aria-pressed]="showPassword()"
              >
                {{ p.t(showPassword() ? 'hide' : 'show') }}
              </button>
            </div>
            <span id="password-error" class="field-error">
              @if (form.controls.password.touched && form.controls.password.invalid) {
                {{ p.t('required') }}
              }
            </span>
          </div>
          <button type="submit" class="button full" [disabled]="busy()">
            {{ p.t(busy() ? 'sending' : 'submitLogin') }} <span aria-hidden="true">↗</span>
          </button>
        </form>
        <p class="form-footer">
          {{ p.t('noAccount') }} <a routerLink="/registrazione">{{ p.t('createAccount') }}</a>
        </p>
      </div>
    </section>
  `,
})
export class Login {
  readonly p = inject(Preferences);
  private readonly auth = inject(Auth);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);
  private readonly route = inject(ActivatedRoute);
  readonly registered = this.route.snapshot.queryParamMap.get('registered') === '1';
  readonly expired = this.route.snapshot.queryParamMap.get('reason') === 'expired';
  readonly form = inject(FormBuilder).nonNullable.group({
    email: ['', [Validators.required, Validators.email, Validators.maxLength(254)]],
    password: ['', Validators.required],
  });
  readonly busy = signal(false);
  readonly showPassword = signal(false);
  readonly failure = signal<ApiFailure | null>(null);

  submit(): void {
    if (this.busy()) return;
    this.form.markAllAsTouched();
    if (this.form.invalid) return;
    this.failure.set(null);
    this.busy.set(true);
    this.auth
      .login(this.form.getRawValue())
      .pipe(
        takeUntilDestroyed(this.destroyRef),
        finalize(() => this.busy.set(false)),
      )
      .subscribe({
        next: () => {
          void this.router.navigateByUrl(this.auth.landing());
        },
        error: (error: unknown) => this.failure.set(apiFailure(error)),
      });
  }
}
