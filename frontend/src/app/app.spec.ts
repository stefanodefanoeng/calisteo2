import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { Component } from '@angular/core';
import { App } from './app';
import { Preferences } from './core/preferences';
import { Auth } from './core/auth/auth';
import { signal } from '@angular/core';

@Component({ template: '' })
class TestPage {}

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [
        provideRouter([
          { path: '', component: TestPage },
          { path: 'area/:role', component: TestPage },
          { path: 'area/amministratore/clienti', component: TestPage },
        ]),
        provideHttpClient(),
      ],
    });
  });

  it('renders the brand, anonymous palette and both preference buttons', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.brand')?.textContent).toContain('CALISTEO');
    expect(document.documentElement.dataset['role']).toBe('VISITATORE');
    expect(element.querySelectorAll('.header-tools button').length).toBe(3);
    expect(element.querySelector('.language')?.textContent?.trim()).toBe('EN');
  });

  it('switches language and theme without storing user details', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const p = TestBed.inject(Preferences);
    p.toggleLanguage();
    p.toggleTheme();
    await fixture.whenStable();
    expect(document.documentElement.lang).toBe('en');
    expect(document.documentElement.dataset['theme']).toBe('dark');
    expect(p.t('login')).toBe('Sign in');
    expect(localStorage.getItem('calisteo.language')).toBe('en');
    expect(localStorage.getItem('calisteo.theme')).toBe('dark');
    expect(localStorage.length).toBe(2);
  });

  it('keeps guest navigation without links to removed sections', async () => {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    const nav: HTMLElement = fixture.nativeElement.querySelector('nav');
    expect(nav.querySelector('a[href="/login"]')?.textContent).toContain('Accedi');
    expect(nav.querySelector('a[href="/registrazione"]')?.textContent).toContain('Unisciti a noi');
    expect(nav.querySelector('a[href*="#metodo"], a[href*="#percorsi"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('.function-nav')).toBeNull();
  });

  it.each([
    ['CLIENTE', 'cliente'],
    ['ISTRUTTORE', 'istruttore'],
    ['AMMINISTRATORE', 'amministratore'],
  ])('shows profile navigation for %s on public and private pages', async (role, path) => {
    TestBed.overrideProvider(Auth, {
      useValue: {
        user: signal({ ruolo: role }),
        landing: signal(`/area/${path}`),
        logout: () => {},
      },
    });
    const fixture = TestBed.createComponent(App);
    const router = TestBed.inject(Router);
    await router.navigateByUrl('/');
    await fixture.whenStable();
    const nav: HTMLElement = fixture.nativeElement.querySelector('#main-nav');
    const profile: HTMLAnchorElement = fixture.nativeElement.querySelector('.function-nav a');
    expect(nav.querySelector('a')).toBeNull();
    expect(nav.querySelector('button')?.textContent).toContain('Esci');
    expect(profile.getAttribute('href')).toBe(`/area/${path}`);
    expect(profile.textContent?.trim()).toBe('Profilo');
    const clients: HTMLAnchorElement | null = fixture.nativeElement.querySelector('.function-nav a[href="/area/amministratore/clienti"]');
    expect(!!clients).toBe(role === 'AMMINISTRATORE');
    expect(profile.getAttribute('aria-current')).toBeNull();
    await router.navigateByUrl(`/area/${path}`);
    await fixture.whenStable();
    expect(profile.getAttribute('aria-current')).toBe('page');
    expect(profile.classList.contains('active')).toBe(true);
    if (clients) {
      await router.navigateByUrl('/area/amministratore/clienti');
      await fixture.whenStable();
      expect(clients.getAttribute('aria-current')).toBe('page');
      expect(profile.getAttribute('aria-current')).toBeNull();
    }
    TestBed.inject(Preferences).toggleLanguage();
    await fixture.whenStable();
    expect(profile.textContent?.trim()).toBe('Profile');
  });

  it('removes profile navigation after logout', async () => {
    const user = signal<{ ruolo: string } | null>({ ruolo: 'CLIENTE' });
    TestBed.overrideProvider(Auth, {
      useValue: {
        user,
        landing: signal('/area/cliente'),
        logout: () => user.set(null),
      },
    });
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.function-nav')).not.toBeNull();
    (fixture.nativeElement.querySelector('#main-nav button') as HTMLButtonElement).click();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.function-nav')).toBeNull();
    expect(fixture.nativeElement.querySelector('#main-nav a[href="/login"]')).not.toBeNull();
  });
});
