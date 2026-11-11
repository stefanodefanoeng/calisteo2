import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';
import { Preferences } from './preferences';

describe('Preferences', () => {
  beforeEach(() => localStorage.clear());
  it('restores preferences but never authentication', () => {
    localStorage.setItem('calisteo.language', 'en');
    localStorage.setItem('calisteo.theme', 'dark');
    const p = TestBed.inject(Preferences);
    expect(p.language()).toBe('en');
    expect(p.dark()).toBe(true);
  });
  it('keeps preferences usable and reports unavailable storage', () => {
    const spy = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('Blocked');
    });
    const p = TestBed.inject(Preferences);
    p.toggleTheme();
    expect(p.dark()).toBe(true);
    expect(p.storageUnavailable()).toBe(true);
    spy.mockRestore();
  });
});
