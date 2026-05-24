import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { tap } from 'rxjs/operators';
import { ApiResponse } from '../models/api.model';
import { AuthResponse, User } from '../models/user.model';
import { environment } from '../../../../environments/environment';

const API = environment.apiUrl;

@Injectable({ providedIn: 'root' })
export class AuthService {
  private _user = signal<User | null>(this.loadUser());

  readonly user = this._user.asReadonly();

  constructor(private http: HttpClient, private router: Router) {}

  register(body: { name: string; email: string; password: string }) {
    return this.http.post<ApiResponse<AuthResponse>>(`${API}/api/auth/register`, body).pipe(
      tap(r => this.persist(r.data))
    );
  }

  login(body: { email: string; password: string }) {
    return this.http.post<ApiResponse<AuthResponse>>(`${API}/api/auth/login`, body).pipe(
      tap(r => this.persist(r.data))
    );
  }

  handleOAuth2(token: string, refreshToken: string) {
    localStorage.setItem('access_token', token);
    localStorage.setItem('refresh_token', refreshToken);
    this.http.get<ApiResponse<User>>(`${API}/api/users/me`).subscribe(r => {
      this._user.set(r.data);
      localStorage.setItem('user_info', JSON.stringify(r.data));
      this.router.navigate(['/chat']);
    });
  }

  logout() {
    localStorage.clear();
    this._user.set(null);
    this.router.navigate(['/login']);
  }

  isLoggedIn() { return !!localStorage.getItem('access_token'); }

  isAdmin() { return this._user()?.roles?.includes('ROLE_ADMIN') ?? false; }

  isPremium() {
    return this._user()?.roles?.some(r => ['ROLE_ADMIN', 'ROLE_PREMIUM'].includes(r)) ?? false;
  }

  private persist(auth: AuthResponse) {
    localStorage.setItem('access_token', auth.accessToken);
    localStorage.setItem('refresh_token', auth.refreshToken);
    localStorage.setItem('user_info', JSON.stringify(auth.user));
    this._user.set(auth.user);
    this.router.navigate(['/chat']);
  }

  private loadUser(): User | null {
    const raw = localStorage.getItem('user_info');
    return raw ? JSON.parse(raw) : null;
  }
}
