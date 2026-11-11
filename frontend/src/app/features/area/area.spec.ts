import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Auth } from '../../core/auth/auth';
import { Ruolo, Utente } from '../../core/auth/auth.models';
import { Area } from './area';

describe('Area', () => {
  const user: Utente = {
    id: 1,
    nome: 'Ada',
    cognome: 'Rossi',
    dataNascita: '1990-01-15',
    sesso: 'ALTRO',
    email: 'ada@example.test',
    ruolo: 'CLIENTE',
    stato: 'ATTIVO',
    dataRegistrazione: '2025-02-10',
  };
  const currentUser = signal<Utente>(user);

  beforeEach(() => {
    localStorage.clear();
    currentUser.set(user);
    TestBed.configureTestingModule({
      imports: [Area],
      providers: [{ provide: Auth, useValue: { user: currentUser } }],
    });
  });

  it.each<[Ruolo, string]>([
    ['CLIENTE', 'Il prossimo passo è il tuo.'],
    ['ISTRUTTORE', 'Ispira. Guida. Fai crescere.'],
    ['AMMINISTRATORE', 'Costruiamo qualcosa di grande.'],
  ])('shows the %s content and account information', async (role, title) => {
    currentUser.set({ ...user, ruolo: role });
    const fixture = TestBed.createComponent(Area);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('.welcome-panel h2')?.textContent?.trim()).toBe(title);
    expect(element.querySelector('.welcome-panel p')?.textContent?.trim()).toBeTruthy();
    expect(element.querySelector('.dashboard-grid article:last-child h2')?.textContent?.trim()).toBe(
      'Profilo',
    );
    const values = Array.from(element.querySelectorAll('dd'), (item) => item.textContent?.trim());
    expect(values).toEqual([
      'Ada Rossi',
      'ada@example.test',
      role === 'CLIENTE' ? 'Cliente' : role === 'ISTRUTTORE' ? 'Istruttore' : 'Amministratore',
      'Attivo',
      '15 gennaio 1990',
      '10 febbraio 2025',
    ]);
  });

  it('displays the expiration notice', async () => {
    currentUser.set({ ...user, stato: 'IN_SCADENZA' });
    const fixture = TestBed.createComponent(Area);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.querySelector('[role="status"]')?.textContent).toContain('in scadenza');
    expect(element.querySelector('.badge')?.textContent?.trim()).toBe('In scadenza');
  });
});
