import { CanActivateFn, Router } from '@angular/router';
import { inject } from '@angular/core';

export const adminGuard: CanActivateFn = () => {
  const raw = localStorage.getItem('user_info');
  if (raw) {
    const user = JSON.parse(raw);
    if (user.roles?.includes('ROLE_ADMIN')) return true;
  }
  inject(Router).navigate(['/chat']);
  return false;
};
