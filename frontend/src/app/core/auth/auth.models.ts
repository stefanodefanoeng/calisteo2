export type Ruolo = 'CLIENTE' | 'ISTRUTTORE' | 'AMMINISTRATORE';
export type StatoCliente = 'DA_ATTIVARE' | 'ATTIVO' | 'IN_SCADENZA' | 'SCADUTO' | 'SOSPESO';
export type Sesso = 'MASCHIO' | 'FEMMINA' | 'ALTRO';

export interface Utente {
  id: number;
  nome: string;
  cognome: string;
  dataNascita: string;
  sesso: Sesso;
  email: string;
  ruolo: Ruolo;
  stato: StatoCliente;
  dataRegistrazione: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RegistrazioneRequest extends LoginRequest {
  nome: string;
  cognome: string;
  dataNascita: string;
  sesso: Sesso;
}

export interface LoginResponse {
  accessToken: string;
  tokenType: string;
  expiresInSeconds: number;
  utente: Utente;
}
