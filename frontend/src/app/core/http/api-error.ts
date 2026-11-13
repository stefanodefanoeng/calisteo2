import { HttpErrorResponse } from '@angular/common/http';
import { TranslationKey } from '../i18n/translations';

export interface ApiFailure {
  message: TranslationKey;
  fields: string[];
}

export function apiFailure(error: unknown, context: 'login' | 'registration' = 'login'): ApiFailure {
  if (!(error instanceof HttpErrorResponse)) return { message: 'serverError', fields: [] };
  const body: unknown = error.error;
  const detail =
    body && typeof body === 'object' && 'detail' in body && typeof body.detail === 'string'
      ? body.detail
      : '';
  let message: TranslationKey = 'serverError';
  switch (error.status) {
    case 0:
      message = 'networkError';
      break;
    case 400:
      message = 'validationError';
      break;
    case 401:
      message = context === 'login' ? 'credentialsError' : 'registrationError';
      break;
    case 403:
      message =
        detail ===
        "L'account è in attesa di attivazione. Contatta la palestra per ricevere assistenza."
          ? 'pendingActivationError'
          : detail === "L'account è scaduto. Contatta la palestra per rinnovare l'iscrizione."
          ? 'expiredError'
          : detail === "L'account è sospeso. Contatta la palestra per ricevere assistenza."
            ? 'suspendedError'
            : 'forbiddenError';
      break;
    case 409:
      message = 'duplicateError';
      break;
  }
  const fields =
    body &&
    typeof body === 'object' &&
    'errors' in body &&
    body.errors &&
    typeof body.errors === 'object'
      ? Object.keys(body.errors)
      : [];
  return { message, fields };
}
