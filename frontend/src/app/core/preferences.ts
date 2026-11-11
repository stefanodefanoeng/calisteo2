import { DOCUMENT } from '@angular/common';
import { Injectable, effect, inject, signal } from '@angular/core';
import { Language, TranslationKey, english, italian } from './i18n/translations';

@Injectable({ providedIn: 'root' })
export class Preferences {
  private readonly document = inject(DOCUMENT);
  readonly storageUnavailable = signal(false);
  readonly language = signal<Language>(this.read('calisteo.language') === 'en' ? 'en' : 'it');
  readonly dark = signal(this.read('calisteo.theme') === 'dark');

  constructor() {
    effect(() => {
      this.document.documentElement.lang = this.language();
      this.document.documentElement.dataset['theme'] = this.dark() ? 'dark' : 'light';
      this.document.title =
        this.language() === 'it'
          ? 'Calisteo | Forza, movimento, comunità'
          : 'Calisteo | Strength, movement, community';
      this.document
        .querySelector('meta[name="description"]')
        ?.setAttribute('content', this.t('description'));
    });
  }

  t(key: TranslationKey): string {
    return (this.language() === 'it' ? italian : english)[key];
  }

  toggleLanguage(): void {
    this.language.update((value) => (value === 'it' ? 'en' : 'it'));
    this.write('calisteo.language', this.language());
  }

  toggleTheme(): void {
    this.dark.update((value) => !value);
    this.write('calisteo.theme', this.dark() ? 'dark' : 'light');
  }

  date(value: string): string {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? '—'
      : new Intl.DateTimeFormat(this.language(), { dateStyle: 'long' }).format(date);
  }

  private read(key: string): string | null {
    try {
      return this.document.defaultView?.localStorage.getItem(key) ?? null;
    } catch {
      this.storageUnavailable.set(true);
      return null;
    }
  }

  private write(key: string, value: string): void {
    try {
      this.document.defaultView?.localStorage.setItem(key, value);
    } catch {
      this.storageUnavailable.set(true);
    }
  }
}
