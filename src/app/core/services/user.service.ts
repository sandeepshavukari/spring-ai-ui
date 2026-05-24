import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { ApiResponse } from '../models/api.model';
import { User } from '../models/user.model';
import { environment } from '../../../../environments/environment';

const API = `${environment.apiUrl}/api`;

@Injectable({ providedIn: 'root' })
export class UserService {
  constructor(private http: HttpClient) {}

  getMe() {
    return this.http.get<ApiResponse<User>>(`${API}/users/me`);
  }

  updateMe(body: { name?: string; profileImageUrl?: string }) {
    return this.http.put<ApiResponse<User>>(`${API}/users/me`, body);
  }

  getAllUsers() {
    return this.http.get<ApiResponse<User[]>>(`${API}/admin/users`);
  }

  updateRoles(userId: number, roles: string[]) {
    return this.http.put<ApiResponse<User>>(`${API}/admin/users/${userId}/roles`, { roles });
  }

  deleteUser(userId: number) {
    return this.http.delete<ApiResponse<void>>(`${API}/admin/users/${userId}`);
  }
}
