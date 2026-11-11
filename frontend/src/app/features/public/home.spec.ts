import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { signal } from '@angular/core';
import { Auth } from '../../core/auth/auth';
import { Home } from './home';

describe('Home', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Home],
      providers: [provideRouter([]), provideHttpClient()],
    });
  });

  it('retains the home content and registration actions without removed sections or links', async () => {
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('#metodo, #percorsi')).toBeNull();
    expect(element.querySelector('a[href*="#metodo"], a[href*="#percorsi"]')).toBeNull();
    expect(element.querySelectorAll('a[href="/registrazione"]').length).toBe(1);
    expect(element.querySelector('.manifesto')).not.toBeNull();
    expect(element.querySelector('.closing')).toBeNull();
    expect(element.textContent).not.toContain('La tua prossima conquista inizia qui.');
    expect(element.querySelector('.hero-art img')?.getAttribute('src')).toBe('pull-up.jpg');
  });

  it('links authenticated users to their area', async () => {
    TestBed.overrideProvider(Auth, {
      useValue: { user: signal({ ruolo: 'CLIENTE' }), landing: signal('/area/cliente') },
    });
    const fixture = TestBed.createComponent(Home);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('a[href="/area/cliente"]')?.textContent).toContain('La tua area');
    expect(element.querySelector('a[href="/registrazione"]')).toBeNull();
  });
});
