import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Auth } from './auth';
import { Ruolo } from './auth.models';

export const authGuard: CanActivateFn = (route) => {
  const auth = inject(Auth);
  const router = inject(Router);
  if (!auth.token()) return router.createUrlTree(['/login']);
  const role = auth.user()?.ruolo;
  return role && role === (route.data['role'] as Ruolo) ? true : router.parseUrl(auth.landing());
};

export const guestGuard: CanActivateFn = () => {
  const auth = inject(Auth);
  const router = inject(Router);
  return auth.token() ? router.parseUrl(auth.landing()) : true;
};
