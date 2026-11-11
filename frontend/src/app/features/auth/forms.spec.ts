import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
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
});
