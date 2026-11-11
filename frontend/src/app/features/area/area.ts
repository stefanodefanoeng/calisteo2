import { Component, inject } from '@angular/core';
import { Auth } from '../../core/auth/auth';
import { Preferences } from '../../core/preferences';

@Component({
  host: { class: 'area-page' },
  template: `
    @if (auth.user(); as user) {
      <section class="section container dashboard">
        <p class="eyebrow">{{ p.t('areaEyebrow') }} / {{ p.t(user.ruolo) }}</p>
        <h1>{{ p.t('hello') }}, {{ user.nome }}<span class="brand-dot">.</span></h1>
        @if (user.stato === 'IN_SCADENZA') {
          <p class="notice" role="status">{{ p.t('expiringNotice') }}</p>
        }
        <div class="dashboard-grid">
          <article class="panel welcome-panel">
            <span class="path-symbol" aria-hidden="true">↗</span>
            <h2>
              {{
                p.t(
                  user.ruolo === 'CLIENTE'
                    ? 'clientTitle'
                    : user.ruolo === 'ISTRUTTORE'
                      ? 'instructorTitle'
                      : 'adminTitle'
                )
              }}
            </h2>
            <p>
              {{
                p.t(
                  user.ruolo === 'CLIENTE'
                    ? 'clientText'
                    : user.ruolo === 'ISTRUTTORE'
                      ? 'instructorText'
                      : 'adminText'
                )
              }}
            </p>
          </article>
          <article class="panel">
            <h2>{{ p.t('account') }}</h2>
            <dl>
              <div>
                <dt>{{ p.t('nome') }}</dt>
                <dd>{{ user.nome }} {{ user.cognome }}</dd>
              </div>
              <div>
                <dt>{{ p.t('email') }}</dt>
                <dd>{{ user.email }}</dd>
              </div>
              <div>
                <dt>{{ p.t('role') }}</dt>
                <dd>{{ p.t(user.ruolo) }}</dd>
              </div>
              <div>
                <dt>{{ p.t('status') }}</dt>
                <dd>
                  <span class="badge">{{ p.t(user.stato) }}</span>
                </dd>
              </div>
              <div>
                <dt>{{ p.t('dataNascita') }}</dt>
                <dd>{{ p.date(user.dataNascita) }}</dd>
              </div>
              <div>
                <dt>{{ p.t('registeredOn') }}</dt>
                <dd>{{ p.date(user.dataRegistrazione) }}</dd>
              </div>
            </dl>
          </article>
        </div>
      </section>
    }
  `,
})
export class Area {
  readonly auth = inject(Auth);
  readonly p = inject(Preferences);
}
