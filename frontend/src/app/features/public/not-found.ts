import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Preferences } from '../../core/preferences';

@Component({
  imports: [RouterLink],
  host: { class: 'not-found-page' },
  template: `<section class="section container closing">
    <p class="eyebrow">404</p>
    <h1>{{ p.t('notFound') }}</h1>
    <p>{{ p.t('notFoundText') }}</p>
    <a class="button" routerLink="/">{{ p.t('home') }}</a>
  </section>`,
})
export class NotFound {
  readonly p = inject(Preferences);
}
