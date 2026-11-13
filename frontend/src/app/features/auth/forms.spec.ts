import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { ActivatedRoute, convertToParamMap } from '@angular/router';
import { vi } from 'vitest';
import { Login } from './login';
import { Register } from './register';

describe('Authentication forms', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('prevents invalid login submissions', () => {
    const fixture = TestBed.createComponent(Login);
    fixture.componentInstance.submit();
    TestBed.inject(HttpTestingController).expectNone('/api/auth/login');
    expect(fixture.componentInstance.form.touched).toBe(true);
  });
  it('retains the login content, validation messages and password visibility control', async () => {
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.classList.contains('login-page')).toBe(true);
    expect(element.querySelector('.auth-intro .lead')?.textContent).toContain('pull-up');
    expect(element.querySelector('a[href="/registrazione"]')).not.toBeNull();
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(element.querySelector('#email-error')?.textContent).toContain('email');
    expect(element.querySelector('#password-error')?.textContent).toContain('campo');
    const password = element.querySelector<HTMLInputElement>('#password')!;
    expect(password.type).toBe('password');
    element.querySelector<HTMLButtonElement>('.reveal')!.click();
    await fixture.whenStable();
    expect(password.type).toBe('text');
  });
  it('keeps blocked-account error in the form and prevents duplicate submissions', () => {
    const fixture = TestBed.createComponent(Login);
    const login = fixture.componentInstance;
    login.form.setValue({ email: 'a@example.test', password: '12345678' });
    login.submit();
    login.submit();
    const request = TestBed.inject(HttpTestingController).expectOne('/api/auth/login');
    request.flush(
      { detail: "L'account è sospeso. Contatta la palestra per ricevere assistenza." },
      { status: 403, statusText: 'Forbidden' },
    );
    expect(login.failure()?.message).toBe('suspendedError');
    expect(login.busy()).toBe(false);
  });
  it('validates birth date, blank names and password confirmation', () => {
    const fixture = TestBed.createComponent(Register);
    const form = fixture.componentInstance.form;
    form.setValue({
      nome: ' ',
      cognome: 'Rossi',
      dataNascita: '2999-01-01',
      sesso: 'ALTRO',
      email: 'a@example.test',
      password: '12345678',
      confirmPassword: 'different',
    });
    expect(form.invalid).toBe(true);
    expect(form.controls.nome.invalid).toBe(true);
    expect(form.controls.dataNascita.invalid).toBe(true);
    expect(form.hasError('mismatch')).toBe(true);
  });
  it('retains the registration fields, feedback and login link', async () => {
    const fixture = TestBed.createComponent(Register);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.classList.contains('register-page')).toBe(true);
    for (const id of ['nome', 'cognome', 'dataNascita', 'sesso', 'email', 'password', 'confirmPassword']) {
      expect(element.querySelector(`#${id}`)).not.toBeNull();
    }
    expect(element.querySelector('#password-hint')?.textContent?.trim()).toBeTruthy();
    expect(element.querySelector('a[href="/login"]')).not.toBeNull();
    fixture.componentInstance.submit();
    await fixture.whenStable();
    expect(element.querySelector('#nome-error')?.textContent?.trim()).toBeTruthy();
    expect(element.querySelector('#password-error')?.textContent?.trim()).toBeTruthy();
    const password = element.querySelector<HTMLInputElement>('#password')!;
    expect(password.type).toBe('password');
    expect(password.getAttribute('aria-describedby')).toContain('password-hint');
    expect(element.querySelector('.reveal')?.getAttribute('aria-label')).toBe('Mostra password');
    element.querySelector<HTMLButtonElement>('.reveal')!.click();
    await fixture.whenStable();
    expect(password.type).toBe('text');
    expect(element.querySelector('.reveal')?.getAttribute('aria-label')).toBe('Nascondi password');
  });
  it('posts the registration contract without confirmation, role or status', () => {
    const fixture = TestBed.createComponent(Register);
    const register = fixture.componentInstance;
    register.form.setValue({
      nome: 'Ada',
      cognome: 'Rossi',
      dataNascita: '1990-01-15',
      sesso: 'FEMMINA',
      email: 'a@example.test',
      password: '12345678',
      confirmPassword: '12345678',
    });
    register.submit();
    const request = TestBed.inject(HttpTestingController).expectOne('/api/auth/register');
    expect(Object.keys(request.request.body).sort()).toEqual(
      ['nome', 'cognome', 'dataNascita', 'sesso', 'email', 'password'].sort(),
    );
    request.flush({ detail: 'Duplicate' }, { status: 409, statusText: 'Conflict' });
    expect(register.failure()?.message).toBe('duplicateError');
  });
  it('redirects after successful registration with an activation-pending notice', () => {
    const router = TestBed.inject(Router);
    const navigate = vi.spyOn(router, 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(Register);
    const register = fixture.componentInstance;
    register.form.setValue({
      nome: 'Ada',
      cognome: 'Rossi',
      dataNascita: '1990-01-15',
      sesso: 'FEMMINA',
      email: 'a@example.test',
      password: '12345678',
      confirmPassword: '12345678',
    });

    register.submit();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/register')
      .flush({ id: 1 });

    expect(navigate).toHaveBeenCalledWith(['/login'], { queryParams: { registered: '1' } });
  });
  it('shows the activation notice after successful registration', async () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { queryParamMap: convertToParamMap({ registered: '1' }) } },
    });
    const fixture = TestBed.createComponent(Login);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.notice')?.textContent).toContain(
      'Avvenuta registrazione. Il tuo account verrà attivato a breve.',
    );
  });
  it('shows only the login error when login fails after registration', async () => {
    TestBed.overrideProvider(ActivatedRoute, {
      useValue: { snapshot: { queryParamMap: convertToParamMap({ registered: '1' }) } },
    });
    const fixture = TestBed.createComponent(Login);
    const login = fixture.componentInstance;
    login.form.setValue({ email: 'a@example.test', password: '12345678' });

    login.submit();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/login')
      .flush(
        {
          detail: "L'account è in attesa di attivazione. Contatta la palestra per ricevere assistenza.",
        },
        { status: 403, statusText: 'Forbidden' },
      );
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.error-box')?.textContent).toContain(
      'Account in attesa di attivazione. Potrai accedere dopo l’attivazione da parte della palestra.',
    );
    expect(element.querySelector('.notice')).toBeNull();
  });
});
