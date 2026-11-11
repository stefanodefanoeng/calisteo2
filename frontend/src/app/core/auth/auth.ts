import { HttpClient } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { LoginRequest, LoginResponse, RegistrazioneRequest, Ruolo, Utente } from './auth.models';

interface Session {
  token: string;
  user: Utente;
  expiresAt: number;
}

export const rolePath: Record<Ruolo, string> = {
  CLIENTE: '/area/cliente',
  ISTRUTTORE: '/area/istruttore',
  AMMINISTRATORE: '/area/amministratore',
};

@Injectable({ providedIn: 'root' })
export class Auth {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly session = signal<Session | null>(null);
  private timer?: ReturnType<typeof setTimeout>;
  readonly user = computed(() => this.session()?.user ?? null);
  readonly landing = computed(() => {
    const role = this.user()?.ruolo;
    return role ? rolePath[role] : '/login';
  });

  login(request: LoginRequest): Observable<LoginResponse> {
    return this.http.post<LoginResponse>('/api/auth/login', request).pipe(
      tap((response) => {
        if (
          !response.accessToken ||
          response.tokenType !== 'Bearer' ||
          !Number.isFinite(response.expiresInSeconds) ||
          response.expiresInSeconds <= 0 ||
          !response.utente ||
          !Object.hasOwn(rolePath, response.utente.ruolo)
        ) {
          throw new Error('Invalid authentication response');
        }
        this.clear();
        const session: Session = {
          token: response.accessToken,
          user: response.utente,
          expiresAt: Date.now() + response.expiresInSeconds * 1000,
        };
        this.session.set(session);
        this.scheduleExpiration();
      }),
    );
  }

  register(request: RegistrazioneRequest): Observable<Utente> {
    return this.http.post<Utente>('/api/auth/register', request);
  }

  token(): string | null {
    const session = this.session();
    if (session && session.expiresAt <= Date.now()) {
      this.expire(session.token);
      return null;
    }
    return session?.token ?? null;
  }

  expire(token: string): void {
    if (this.session()?.token !== token) return;
    this.clear();
    void this.router.navigate(['/login'], { queryParams: { reason: 'expired' } });
  }

  logout(): void {
    this.clear();
    void this.router.navigate(['/']);
  }

  private scheduleExpiration(): void {
    const session = this.session();
    if (!session) return;
    const remaining = session.expiresAt - Date.now();
    this.timer = setTimeout(
      () => {
        if (Date.now() >= session.expiresAt) this.expire(session.token);
        else this.scheduleExpiration();
      },
      Math.min(remaining, 2_147_483_647),
    );
  }

  private clear(): void {
    clearTimeout(this.timer);
    this.session.set(null);
  }
}
