import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import { App } from './app';
import { Preferences } from './core/preferences';

describe('App', () => {
  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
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
});
