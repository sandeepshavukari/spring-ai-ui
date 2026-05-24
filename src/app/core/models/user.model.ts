export interface User {
  id: number;
  name: string;
  email: string;
  roles: string[];
  provider: string;
  profileImageUrl?: string;
  dailyRequestCount: number;
  createdAt: string;
}

export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  tokenType: string;
  user: User;
}
