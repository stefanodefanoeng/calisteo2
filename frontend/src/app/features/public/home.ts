import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Auth } from '../../core/auth/auth';
import { Preferences } from '../../core/preferences';

@Component({
  imports: [RouterLink],
  host: { class: 'home-page' },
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
        </div>
        <p class="hero-note">{{ p.t('heroNote') }}</p>
      </div>
      <div class="hero-art" aria-hidden="true">
        <img src="pull-up.jpg" alt="" />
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
  `,
})
export class Home {
  readonly p = inject(Preferences);
  readonly auth = inject(Auth);
}
