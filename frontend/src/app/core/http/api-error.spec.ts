import { HttpErrorResponse } from '@angular/common/http';
import { apiFailure } from './api-error';
import { english, italian } from '../i18n/translations';

describe('Localized API errors', () => {
  for (const [status, message] of [
    [0, 'networkError'],
    [400, 'validationError'],
    [401, 'credentialsError'],
    [409, 'duplicateError'],
    [500, 'serverError'],
  ] as const) {
    it(`maps HTTP ${status} to a localized message`, () => {
      expect(apiFailure(new HttpErrorResponse({ status })).message).toBe(message);
      expect(english[message]).toBeTruthy();
      expect(italian[message]).toBeTruthy();
    });
  }
  it('maps blocked states and preserves unknown 403 as a generic localized denial', () => {
    expect(
      apiFailure(
        new HttpErrorResponse({
          status: 403,
          error: {
            detail: "L'account è scaduto. Contatta la palestra per rinnovare l'iscrizione.",
          },
        }),
      ).message,
    ).toBe('expiredError');
    expect(
      apiFailure(
        new HttpErrorResponse({
          status: 403,
          error: {
            detail: "L'account è sospeso. Contatta la palestra per ricevere assistenza.",
          },
        }),
      ).message,
    ).toBe('suspendedError');
    expect(
      apiFailure(new HttpErrorResponse({ status: 403, error: { detail: 'Unknown message' } }))
        .message,
    ).toBe('forbiddenError');
  });
  it('extracts invalid field names without displaying raw backend messages', () => {
    expect(
      apiFailure(new HttpErrorResponse({ status: 400, error: { errors: { email: 'invalid' } } }))
        .fields,
    ).toEqual(['email']);
  });
  it('has a complete English dictionary', () => {
    expect(Object.keys(english).sort()).toEqual(Object.keys(italian).sort());
  });
});
