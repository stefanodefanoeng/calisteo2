import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth/auth';
import { Preferences } from '../../core/preferences';

@Component({
  imports: [RouterLink],
  template: `
    <section class="hero container">
      <div class="hero-copy">
        <p class="eyebrow"><span class="live-dot"></span>{{ p.t('eyebrow') }}</p>
        <h1>
          {{ p.t('heroFirst') }}<br /><span>{{ p.t('heroSecond') }}</span>
        </h1>
        <p class="lead">{{ p.t('heroText') }}</p>
        <div class="actions">
          <a class="button" [routerLink]="auth.user() ? auth.landing() : '/registrazione'"
            >{{ p.t(auth.user() ? 'area' : 'start') }} <span aria-hidden="true">↗</span></a
          >
          <a class="text-link" routerLink="/" fragment="metodo"
            >{{ p.t('discover') }} <span aria-hidden="true">↓</span></a
          >
        </div>
        <p class="hero-note">{{ p.t('heroNote') }}</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <div class="art-grid"></div>
        <div class="art-orbit orbit-one"></div>
        <div class="art-orbit orbit-two"></div>
        <svg class="athlete" viewBox="0 0 440 500">
          <path class="bar" d="M40 95h360M75 95v380M365 95v380" />
          <path
            class="body"
            d="m151 101 32 67 36 42 37-41 32-68M219 213l-4 108-43 92-26 48M215 321l47 79 38 39"
          />
          <circle cx="221" cy="170" r="23" />
        </svg>
        <div class="art-caption">
          <span>{{ p.t('artCulture') }}</span
          ><strong>{{ p.t('artFirst') }}<br />{{ p.t('artSecond') }}</strong>
        </div>
        <span class="art-index">01 — ∞</span>
      </div>
    </section>
    <div class="manifesto">
      <div class="container">
        {{ p.t('discipline') }} <span aria-hidden="true">↗</span> CALISTEO
      </div>
    </div>
    <section id="metodo" class="section container">
      <p class="eyebrow">01 / {{ p.t('method') }}</p>
      <div class="section-heading">
        <h2>{{ p.t('methodTitle') }}</h2>
        <p>{{ p.t('methodText') }}</p>
      </div>
      <div class="three-grid principles">
        @for (item of principles; track item.title; let index = $index) {
          <article>
            <span class="number">0{{ index + 1 }}</span>
            <h3>{{ p.t(item.title) }}</h3>
            <p>{{ p.t(item.text) }}</p>
          </article>
        }
      </div>
    </section>
    <section id="percorsi" class="section paths-section">
      <div class="container">
        <p class="eyebrow">02 / {{ p.t('paths') }}</p>
        <div class="section-heading">
          <h2>{{ p.t('pathsTitle') }}</h2>
          <p>{{ p.t('pathsText') }}</p>
        </div>
        <div class="two-grid">
          <article class="path-card">
            <span class="path-symbol" aria-hidden="true">↗</span
            ><span class="eyebrow">{{ p.t('groupTag') }}</span>
            <h3>{{ p.t('courses') }}</h3>
            <p>{{ p.t('coursesText') }}</p>
          </article>
          <article class="path-card alternate">
            <span class="path-symbol" aria-hidden="true">◎</span
            ><span class="eyebrow">{{ p.t('personalTag') }}</span>
            <h3>{{ p.t('personal') }}</h3>
            <p>{{ p.t('personalText') }}</p>
          </article>
        </div>
        <p class="availability">{{ p.t('future') }}</p>
      </div>
    </section>
    <section class="section container closing">
      <span class="eyebrow">{{ p.t('closingTag') }}</span>
      <h2>{{ p.t('closing') }}</h2>
      <p>{{ p.t('closingText') }}</p>
      <a class="button" [routerLink]="auth.user() ? auth.landing() : '/registrazione'"
        >{{ p.t(auth.user() ? 'area' : 'start') }} <span aria-hidden="true">↗</span></a
      >
    </section>
  `,
})
export class Home {
  readonly p = inject(Preferences);
  readonly auth = inject(Auth);
  readonly principles = [
    { title: 'technique', text: 'techniqueText' },
    { title: 'progression', text: 'progressionText' },
    { title: 'community', text: 'communityText' },
  ] as const;
}
