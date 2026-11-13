import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Preferences } from '../../core/preferences';
import { Clienti } from './clienti';
import { ClientiPage } from './clienti.service';

describe('Clienti', () => {
  const first: ClientiPage = {
    clienti: [{ id: 1, nome: 'Ada', cognome: 'Rossi', email: 'ada@example.test', stato: 'ATTIVO' }],
    pagina: 0, dimensione: 10, totaleElementi: 11, totalePagine: 2,
  };
  let http: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [Clienti],
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('offers the pending activation filter and sends it to the API', async () => {
    const fixture = TestBed.createComponent(Clienti);
    http.expectOne(r => r.url === '/api/admin/clienti').flush(first);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    element.querySelector<HTMLButtonElement>('[aria-controls="client-filters"]')!.click();
    await fixture.whenStable();
    const select = element.querySelector<HTMLSelectElement>('#client-status')!;
    const pending = Array.from(select.options).find(option => option.value === 'DA_ATTIVARE');
    expect(pending?.textContent?.trim()).toBe('Da attivare');
    expect(select.value).toBe('');

    select.value = 'DA_ATTIVARE';
    select.dispatchEvent(new Event('change'));
    element.querySelector<HTMLFormElement>('form')!.dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    );
    const filtered = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(filtered.request.params.get('stato')).toBe('DA_ATTIVARE');
    filtered.flush({
      clienti: [{ id: 2, nome: 'Maria', cognome: 'Rossi', email: 'maria@example.test', stato: 'DA_ATTIVARE' }],
      pagina: 0, dimensione: 10, totaleElementi: 1, totalePagine: 1,
    });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('maria@example.test');
  });

  it('toggles filters without changing the query and clears applied and draft filters', async () => {
    const fixture = TestBed.createComponent(Clienti);
    http.expectOne(r => r.url === '/api/admin/clienti').flush(first);
    await fixture.whenStable();

    const element: HTMLElement = fixture.nativeElement;
    const toggle = element.querySelector<HTMLButtonElement>('[aria-controls="client-filters"]')!;
    const form = element.querySelector<HTMLFormElement>('#client-filters')!;
    expect(form.hidden).toBe(true);
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.textContent).toContain('Mostra filtri');

    toggle.click();
    await fixture.whenStable();
    expect(form.hidden).toBe(false);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    http.expectNone(r => r.url === '/api/admin/clienti');

    fixture.componentInstance.form.patchValue({ ricerca: 'Bozza iniziale' });
    toggle.click();
    await fixture.whenStable();
    expect(element.textContent).not.toContain('Filtri attivi');
    toggle.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.form.controls.ricerca.value).toBe('Bozza iniziale');
    http.expectNone(r => r.url === '/api/admin/clienti');

    fixture.componentInstance.form.setValue({ ricerca: '  Rossi  ', stato: 'DA_ATTIVARE' });
    fixture.componentInstance.cerca();
    const filtered = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(filtered.request.params.get('ricerca')).toBe('Rossi');
    expect(filtered.request.params.get('stato')).toBe('DA_ATTIVARE');
    filtered.flush(first);
    await fixture.whenStable();
    expect(form.hidden).toBe(false);
    expect(element.textContent).toContain('Filtri attivi');

    fixture.componentInstance.form.setValue({ ricerca: 'Bozza', stato: 'SOSPESO' });
    toggle.click();
    await fixture.whenStable();
    expect(form.hidden).toBe(true);
    expect(element.textContent).toContain('Filtri attivi');
    http.expectNone(r => r.url === '/api/admin/clienti');

    fixture.componentInstance.cambiaPagina(1);
    const second = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(second.request.params.get('pagina')).toBe('1');
    expect(second.request.params.get('ricerca')).toBe('Rossi');
    expect(second.request.params.get('stato')).toBe('DA_ATTIVARE');
    second.flush({ ...first, pagina: 1 });
    await fixture.whenStable();

    const clear = Array.from(element.querySelectorAll('button'))
      .find(button => button.textContent?.includes('Azzera filtri'))!;
    clear.click();
    const reset = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(reset.request.params.get('pagina')).toBe('0');
    expect(reset.request.params.get('ricerca')).toBe('');
    expect(reset.request.params.has('stato')).toBe(false);
    reset.flush(first);
    await fixture.whenStable();
    expect(element.textContent).not.toContain('Filtri attivi');
    expect(fixture.componentInstance.form.getRawValue()).toEqual({ ricerca: '', stato: '' });
    expect(form.hidden).toBe(true);
    expect(document.activeElement).toBe(toggle);
  });

  it('translates filter controls', async () => {
    const fixture = TestBed.createComponent(Clienti);
    http.expectOne(r => r.url === '/api/admin/clienti').flush(first);
    TestBed.inject(Preferences).toggleLanguage();
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    const toggle = element.querySelector<HTMLButtonElement>('[aria-controls="client-filters"]')!;
    expect(toggle.textContent).toContain('Show filters');
    toggle.click();
    await fixture.whenStable();
    expect(toggle.textContent).toContain('Hide filters');
    fixture.componentInstance.form.patchValue({ stato: 'DA_ATTIVARE' });
    fixture.componentInstance.cerca();
    http.expectOne(r => r.url === '/api/admin/clienti').flush(first);
    await fixture.whenStable();
    expect(element.textContent).toContain('Filters active');
    expect(element.textContent).toContain('Clear filters');
  });

  it('loads clients and sends applied filters and pagination', async () => {
    const fixture = TestBed.createComponent(Clienti);
    const request = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(request.request.params.get('pagina')).toBe('0');
    expect(request.request.params.get('dimensione')).toBe('10');
    request.flush(first);
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('ada@example.test');
    fixture.componentInstance.form.setValue({ ricerca: '  Rossi  ', stato: 'SOSPESO' });
    fixture.componentInstance.cerca();
    const filtered = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(filtered.request.params.get('ricerca')).toBe('Rossi');
    expect(filtered.request.params.get('stato')).toBe('SOSPESO');
    filtered.flush(first);
    fixture.componentInstance.cambiaPagina(1);
    const second = http.expectOne(r => r.url === '/api/admin/clienti');
    expect(second.request.params.get('pagina')).toBe('1');
    expect(second.request.params.get('stato')).toBe('SOSPESO');
    second.flush({ ...first, pagina: 1, clienti: [] });
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('Nessun cliente');
    fixture.componentInstance.cambiaPagina(-1);
    http.expectOne(r => r.params.get('pagina') === '0').flush(first);
  });

  it('cancels stale searches, shows errors, and translates empty results', async () => {
    const fixture = TestBed.createComponent(Clienti);
    const initial = http.expectOne(r => r.url === '/api/admin/clienti');
    fixture.componentInstance.cerca();
    expect(initial.cancelled).toBe(true);
    http.expectOne(r => r.url === '/api/admin/clienti').flush('error', { status: 500, statusText: 'Error' });
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
    fixture.componentInstance.cerca();
    http.expectOne(r => r.url === '/api/admin/clienti').flush({
      clienti: [], pagina: 0, dimensione: 10, totaleElementi: 0, totalePagine: 0,
    });
    TestBed.inject(Preferences).toggleLanguage();
    await fixture.whenStable();
    expect(fixture.nativeElement.textContent).toContain('No clients found');
    expect(fixture.nativeElement.querySelector('[role="alert"]')).toBeNull();
  });
});
