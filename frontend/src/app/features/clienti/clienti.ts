import { Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { BehaviorSubject, catchError, map, of, switchMap, tap } from 'rxjs';
import { StatoCliente } from '../../core/auth/auth.models';
import { ApiFailure, apiFailure } from '../../core/http/api-error';
import { Preferences } from '../../core/preferences';
import { ApiFeedback } from '../../shared/ui/api-feedback';
import { ClientiPage, ClientiQuery, ClientiService } from './clienti.service';

@Component({
  imports: [ReactiveFormsModule, ApiFeedback],
  host: { class: 'clienti-page' },
  template: `
    <section class="container clienti-section">
      <div class="clienti-heading">
        <h1>{{ p.t('clients') }}</h1>
        <div class="clienti-filter-controls">
          <button #filterToggle type="button" class="clienti-page-button"
            [attr.aria-expanded]="filtersOpen()" aria-controls="client-filters"
            (click)="toggleFilters()">
            {{ p.t(filtersOpen() ? 'hideFilters' : 'showFilters') }}
          </button>
          @if (filtersApplied()) {
            <span>{{ p.t('activeFilters') }}</span>
            <button type="button" class="clienti-page-button" (click)="azzeraFiltri(); filterToggle.focus()">
              {{ p.t('clearFilters') }}
            </button>
          }
        </div>
      </div>
      <form id="client-filters" class="clienti-filters" [hidden]="!filtersOpen()"
        [formGroup]="form" (ngSubmit)="cerca()">
        <div>
          <label for="client-search">{{ p.t('clientSearch') }}</label>
          <input id="client-search" type="search" formControlName="ricerca" maxlength="100" />
        </div>
        <div>
          <label for="client-status">{{ p.t('status') }}</label>
          <select id="client-status" formControlName="stato">
            <option value="">{{ p.t('allStatuses') }}</option>
            @for (stato of stati; track stato) {
              <option [value]="stato">{{ p.t(stato) }}</option>
            }
          </select>
        </div>
        <button class="button" type="submit">{{ p.t('search') }}</button>
      </form>
      <app-api-feedback [failure]="failure()" />
      @if (loading()) {
        <p role="status">{{ p.t('loadingClients') }}</p>
      } @else if (page(); as result) {
        <p class="clienti-total" aria-live="polite">{{ p.t('clientsTotal') }}: {{ result.totaleElementi }}</p>
        @if (result.clienti.length) {
          <div class="clienti-table-wrap">
            <table>
              <thead><tr>
                <th scope="col">{{ p.t('nome') }}</th><th scope="col">{{ p.t('cognome') }}</th>
                <th scope="col">{{ p.t('email') }}</th><th scope="col">{{ p.t('status') }}</th>
              </tr></thead>
              <tbody>
                @for (cliente of result.clienti; track cliente.id) {
                  <tr><td>{{ cliente.nome }}</td><td>{{ cliente.cognome }}</td>
                    <td>{{ cliente.email }}</td><td><span class="badge">{{ p.t(cliente.stato) }}</span></td></tr>
                }
              </tbody>
            </table>
          </div>
        } @else {
          <p role="status">{{ p.t('noClients') }}</p>
        }
        @if (result.totalePagine > 1 || result.pagina > 0) {
          <nav class="clienti-pagination" [attr.aria-label]="p.t('pagination')">
            <button type="button" class="clienti-page-button" [disabled]="result.pagina === 0" (click)="cambiaPagina(-1)">{{ p.t('previous') }}</button>
            <span>{{ p.t('page') }} {{ result.pagina + 1 }} / {{ result.totalePagine }}</span>
            <button type="button" class="clienti-page-button" [disabled]="result.pagina + 1 >= result.totalePagine" (click)="cambiaPagina(1)">{{ p.t('next') }}</button>
          </nav>
        }
      }
    </section>
  `,
})
export class Clienti {
  readonly p = inject(Preferences);
  private readonly service = inject(ClientiService);
  private readonly destroyRef = inject(DestroyRef);
  readonly stati: StatoCliente[] = ['DA_ATTIVARE', 'ATTIVO', 'IN_SCADENZA', 'SCADUTO', 'SOSPESO'];
  readonly form = inject(FormBuilder).nonNullable.group({
    ricerca: '',
    stato: ['' as StatoCliente | ''],
  });
  readonly loading = signal(false);
  readonly failure = signal<ApiFailure | null>(null);
  readonly page = signal<ClientiPage | null>(null);
  readonly filtersOpen = signal(false);
  readonly filtersApplied = signal(false);
  private readonly query = new BehaviorSubject<ClientiQuery>({ pagina: 0, ricerca: '', stato: '' });

  constructor() {
    this.query.pipe(
      tap(() => { this.loading.set(true); this.failure.set(null); this.page.set(null); }),
      switchMap(query => this.service.cerca(query).pipe(
        map(page => ({ page, failure: null })),
        catchError((error: unknown) => of({ page: null, failure: apiFailure(error) })),
      )),
      takeUntilDestroyed(this.destroyRef),
    ).subscribe(result => {
      this.page.set(result.page);
      this.failure.set(result.failure);
      this.loading.set(false);
    });
  }

  toggleFilters(): void {
    this.filtersOpen.update(open => !open);
  }

  cerca(): void {
    const values = this.form.getRawValue();
    const ricerca = values.ricerca.trim();
    this.filtersApplied.set(!!ricerca || !!values.stato);
    this.query.next({ pagina: 0, ricerca, stato: values.stato });
  }

  azzeraFiltri(): void {
    this.form.reset({ ricerca: '', stato: '' });
    this.filtersApplied.set(false);
    this.query.next({ pagina: 0, ricerca: '', stato: '' });
  }

  cambiaPagina(offset: number): void {
    const page = this.page();
    if (!page) return;
    const target = page.pagina + offset;
    if (target >= 0 && (offset < 0 || target < page.totalePagine)) {
      this.query.next({ ...this.query.value, pagina: target });
    }
  }
}
