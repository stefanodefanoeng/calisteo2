import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors, HttpClient } from '@angular/common/http';
import { provideHttpClientTesting, HttpTestingController } from '@angular/common/http/testing';
import { Router, provideRouter } from '@angular/router';
import { vi } from 'vitest';
import { Auth } from './auth';
import { LoginResponse, Ruolo } from './auth.models';
import { authInterceptor } from '../http/auth.interceptor';

export function loginResponse(role: Ruolo = 'CLIENTE', token = 'demo-token'): LoginResponse {
  return {
    accessToken: token,
    tokenType: 'Bearer',
    expiresInSeconds: 900,
    utente: {
      id: 1,
      nome: 'Ada',
      cognome: 'Rossi',
      dataNascita: '1990-01-15',
      sesso: 'FEMMINA',
      email: 'ada@example.test',
      ruolo: role,
      stato: 'ATTIVO',
      dataRegistrazione: '2026-01-01T10:00:00',
    },
  };
}

describe('Authentication and HTTP boundary', () => {
  let auth: Auth;
  let http: HttpTestingController;
  let client: HttpClient;
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    auth = TestBed.inject(Auth);
    http = TestBed.inject(HttpTestingController);
    client = TestBed.inject(HttpClient);
    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
  });
  afterEach(() => {
    auth.logout();
    http.verify();
    vi.useRealTimers();
  });

  function signIn(role: Ruolo = 'CLIENTE', token = 'demo-token'): void {
    auth.login({ email: 'ada@example.test', password: 'test-password' }).subscribe();
    const req = http.expectOne('/api/auth/login');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush(loginResponse(role, token));
  }

  for (const [role, path] of [
    ['CLIENTE', '/area/cliente'],
    ['ISTRUTTORE', '/area/istruttore'],
    ['AMMINISTRATORE', '/area/amministratore'],
  ] as const) {
    it(`routes ${role} to its own landing without persistent session storage`, () => {
      signIn(role);
      expect(auth.landing()).toBe(path);
      expect(auth.user()?.ruolo).toBe(role);
      expect(localStorage.length).toBe(0);
      expect(sessionStorage.length).toBe(0);
    });
  }

  it('registers only supplied public fields without adding role or status', () => {
    const request = {
      email: 'a@example.test',
      password: '12345678',
      nome: 'Ada',
      cognome: 'Rossi',
      dataNascita: '1990-01-15',
      sesso: 'FEMMINA' as const,
    };
    auth.register(request).subscribe();
    const req = http.expectOne('/api/auth/register');
    expect(req.request.body).toEqual(request);
    req.flush(loginResponse().utente);
    expect(auth.user()).toBeNull();
  });

  it('attaches token only to protected local API requests', () => {
    signIn();
    client.get('/api/private').subscribe();
    const protectedRequest = http.expectOne('/api/private');
    expect(protectedRequest.request.headers.get('Authorization')).toBe('Bearer demo-token');
    protectedRequest.flush({});
    for (const url of [
      'https://outside.example/api/private',
      '/api-other/test',
      '/api/auth/login',
    ]) {
      client.get(url).subscribe();
      const request = http.expectOne(url);
      expect(request.request.headers.has('Authorization')).toBe(false);
      request.flush({});
    }
  });

  it('does not expire a new session due to a delayed 401 from the old session', () => {
    signIn();
    client.get('/api/old').subscribe({ error: () => undefined });
    const old = http.expectOne('/api/old');
    signIn('CLIENTE', 'new-token');
    old.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.token()).toBe('new-token');
  });

  it('expires the session on authenticated 401, but not on 403', () => {
    signIn();
    client.get('/api/private').subscribe({ error: () => undefined });
    http.expectOne('/api/private').flush({}, { status: 403, statusText: 'Forbidden' });
    expect(auth.token()).toBe('demo-token');
    client.get('/api/private').subscribe({ error: () => undefined });
    http.expectOne('/api/private').flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.user()).toBeNull();
  });

  it('expires automatically at the configured deadline', () => {
    vi.useFakeTimers();
    signIn();
    vi.advanceTimersByTime(900_000);
    expect(auth.user()).toBeNull();
    expect(auth.token()).toBeNull();
  });

  it('checks deadline when returning from an inactive tab and clears on logout', () => {
    signIn();
    const now = vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 901_000);
    expect(auth.token()).toBeNull();
    now.mockRestore();
    signIn();
    auth.logout();
    expect(auth.user()).toBeNull();
  });
});
