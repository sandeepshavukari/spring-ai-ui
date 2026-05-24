import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const authGuard: CanActivateFn = () => {
  if (localStorage.getItem('access_token')) return true;
  inject(Router).navigate(['/login']);
  return false;
};
