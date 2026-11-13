import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { StatoCliente } from '../../core/auth/auth.models';

export interface Cliente {
  id: number;
  nome: string;
  cognome: string;
  email: string;
  stato: StatoCliente;
}

export interface ClientiPage {
  clienti: Cliente[];
  pagina: number;
  dimensione: number;
  totaleElementi: number;
  totalePagine: number;
}

export interface ClientiQuery {
  pagina: number;
  ricerca: string;
  stato: StatoCliente | '';
}

@Injectable({ providedIn: 'root' })
export class ClientiService {
  private readonly http = inject(HttpClient);

  cerca(query: ClientiQuery) {
    let params = new HttpParams()
      .set('pagina', query.pagina)
      .set('dimensione', 10)
      .set('ricerca', query.ricerca);
    if (query.stato) params = params.set('stato', query.stato);
    return this.http.get<ClientiPage>('/api/admin/clienti', { params });
  }
}
