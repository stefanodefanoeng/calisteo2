import { Component, inject, input } from '@angular/core';
import { ApiFailure } from '../../core/http/api-error';
import { Preferences } from '../../core/preferences';
import { TranslationKey } from '../../core/i18n/translations';

const fieldLabels: Record<string, TranslationKey> = {
  nome: 'nome',
  cognome: 'cognome',
  email: 'email',
  password: 'password',
  sesso: 'sesso',
  dataNascita: 'dataNascita',
};

@Component({
  selector: 'app-api-feedback',
  template: `
    @if (failure(); as error) {
      <div class="error-box" role="alert">
        <p>{{ p.t(error.message) }}</p>
        @if (error.fields.length) {
          <ul>
            @for (field of error.fields; track field) {
              <li>{{ label(field) }}: {{ p.t('required') }}</li>
            }
          </ul>
        }
      </div>
    }
  `,
})
export class ApiFeedback {
  readonly failure = input<ApiFailure | null>(null);
  readonly p = inject(Preferences);
  label(field: string): string {
    return this.p.t(fieldLabels[field] ?? 'validationError');
  }
}
