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
