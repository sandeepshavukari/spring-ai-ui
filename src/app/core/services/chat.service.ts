import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ApiResponse } from '../models/api.model';
import { ChatRequest, ChatSession, Message } from '../models/chat.model';
import { environment } from '../../../../environments/environment';

const API          = `${environment.apiUrl}/api/chat`;
const REFRESH_URL  = `${environment.apiUrl}/api/auth/refresh`;

@Injectable({ providedIn: 'root' })
export class ChatService {
  constructor(private http: HttpClient, private router: Router) {}

  getSessions() {
    return this.http.get<ApiResponse<ChatSession[]>>(`${API}/sessions`);
  }

  createSession() {
    return this.http.post<ApiResponse<ChatSession>>(`${API}/sessions`, {});
  }

  deleteSession(id: number) {
    return this.http.delete<ApiResponse<void>>(`${API}/sessions/${id}`);
  }

  getMessages(sessionId: number) {
    return this.http.get<ApiResponse<Message[]>>(`${API}/sessions/${sessionId}/messages`);
  }

  sendMessage(request: ChatRequest) {
    return this.http.post<ApiResponse<Message>>(`${API}/message`, request);
  }

  async streamMessage(
    request: ChatRequest,
    onChunk: (chunk: string) => void,
    onDone: () => void,
    onError: (err: string) => void
  ) {
    let token = localStorage.getItem('access_token');

    // No token at all — kick to login immediately
    if (!token) {
      localStorage.clear();
      this.router.navigate(['/login']);
      return;
    }

    try {
      let response = await this.doStreamFetch(request, token);

      // ── 401: try to refresh the access token once, then retry ──────────
      if (response.status === 401) {
        token = await this.tryRefresh();
        if (!token) {
          // Refresh failed — already navigated to login inside tryRefresh()
          return;
        }
        // Retry with fresh token
        response = await this.doStreamFetch(request, token);
      }

      // Still not OK after refresh attempt
      if (response.status === 401) {
        localStorage.clear();
        this.router.navigate(['/login']);
        return;
      }

      if (!response.ok) {
        onError(`Server error: ${response.status}`);
        return;
      }

      // ── Read the SSE stream ─────────────────────────────────────────────
      const reader  = response.body!.getReader();
      const decoder = new TextDecoder();
      let buffer    = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() ?? '';

        for (const line of lines) {
          if (line.startsWith('data:')) {
            onChunk(line.slice(5));
          }
        }
      }
      onDone();

    } catch (e: any) {
      onError(e.message ?? 'Stream failed');
    }
  }

  // ── Private helpers ──────────────────────────────────────────────────────

  private doStreamFetch(request: ChatRequest, token: string): Promise<Response> {
    return fetch(`${API}/stream`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(request)
    });
  }

  /**
   * Attempts to exchange the stored refresh token for a new access token.
   * Stores the new tokens in localStorage if successful.
   * Returns the new access token string, or null (and navigates to /login) on failure.
   */
  private async tryRefresh(): Promise<string | null> {
    const refreshToken = localStorage.getItem('refresh_token');
    if (!refreshToken) {
      localStorage.clear();
      this.router.navigate(['/login']);
      return null;
    }

    try {
      const res = await fetch(REFRESH_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });

      if (!res.ok) throw new Error('Refresh failed');

      const json = await res.json();           // { success, data: { accessToken, refreshToken, ... } }
      const newAccess  = json.data.accessToken  as string;
      const newRefresh = json.data.refreshToken as string;

      localStorage.setItem('access_token',  newAccess);
      localStorage.setItem('refresh_token', newRefresh);
      return newAccess;

    } catch {
      localStorage.clear();
      this.router.navigate(['/login']);
      return null;
    }
  }
}
