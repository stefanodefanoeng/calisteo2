import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { NotFound } from './not-found';

describe('NotFound', () => {
  it('displays the missing page message and a link home', async () => {
    localStorage.clear();
    TestBed.configureTestingModule({ imports: [NotFound], providers: [provideRouter([])] });
    const fixture = TestBed.createComponent(NotFound);
    await fixture.whenStable();
    const element: HTMLElement = fixture.nativeElement;
    expect(element.classList.contains('not-found-page')).toBe(true);
    expect(element.textContent).toContain('404');
    expect(element.querySelector('h1')?.textContent).toContain('Qui non');
    expect(element.querySelector('a[href="/"]')?.textContent).toContain('Torna alla home');
  });
});
