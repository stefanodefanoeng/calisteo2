import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/auth.guard';

export const routes: Routes = [
  { path: '', loadComponent: () => import('./features/public/home').then((m) => m.Home) },
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
  },
  {
    path: 'registrazione',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register').then((m) => m.Register),
  },
  ...(['cliente', 'istruttore', 'amministratore'] as const).map((role) => ({
    path: `area/${role}`,
    canActivate: [authGuard],
    data: { role: role.toUpperCase() },
    loadComponent: () => import('./features/area/area').then((m) => m.Area),
  })),
  {
    path: '**',
    loadComponent: () => import('./features/public/not-found').then((m) => m.NotFound),
  },
];
