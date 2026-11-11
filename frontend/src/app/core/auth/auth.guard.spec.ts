import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import {
  ActivatedRouteSnapshot,
  RouterStateSnapshot,
  UrlTree,
  provideRouter,
} from '@angular/router';
import { Auth } from './auth';
import { authGuard, guestGuard } from './auth.guard';

describe('Route guards', () => {
  beforeEach(() =>
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }),
  );
  afterEach(() => {
    TestBed.inject(Auth).logout();
    TestBed.inject(HttpTestingController).verify();
  });

  it('redirects an anonymous visitor to login', () => {
    const result = TestBed.runInInjectionContext(() =>
      authGuard(new ActivatedRouteSnapshot(), {} as RouterStateSnapshot),
    );
    expect(result instanceof UrlTree && result.toString()).toBe('/login');
  });

  it('permits the matching role and redirects a different role to its own area', () => {
    const auth = TestBed.inject(Auth);
    auth.login({ email: 'demo@example.test', password: '12345678' }).subscribe();
    TestBed.inject(HttpTestingController)
      .expectOne('/api/auth/login')
      .flush({
        accessToken: 'test-token',
        tokenType: 'Bearer',
        expiresInSeconds: 900,
        utente: { ruolo: 'ISTRUTTORE' },
      });
    const route = new ActivatedRouteSnapshot();
    route.data = { role: 'ISTRUTTORE' };
    expect(TestBed.runInInjectionContext(() => authGuard(route, {} as RouterStateSnapshot))).toBe(
      true,
    );
    route.data = { role: 'AMMINISTRATORE' };
    const denied = TestBed.runInInjectionContext(() => authGuard(route, {} as RouterStateSnapshot));
    expect(denied instanceof UrlTree && denied.toString()).toBe('/area/istruttore');
    const guest = TestBed.runInInjectionContext(() => guestGuard(route, {} as RouterStateSnapshot));
    expect(guest instanceof UrlTree && guest.toString()).toBe('/area/istruttore');
  });
});
