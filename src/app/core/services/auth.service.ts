import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { CookieService } from 'ngx-cookie-service';
import { environment } from '../environment/environment';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  env = environment.apiBaseUrl;
  private apiUrl = this.env + '/auth'; // API Login
  private userRole: string | null = null; // Role sementara untuk frontend
  private accessCode: string | null = null; // AccessCode sementara untuk frontend

  constructor(
    private http: HttpClient,
    private cookieService: CookieService,
  ) {}

  login(username: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, {
      identityNumber: username,
      password: password,
      accessCode: password,
    });
  }

  setAuthToken(token: string): void {
    sessionStorage.setItem('authToken', token);
  }

  getAuthToken(): string {
    const token = sessionStorage.getItem('authToken') || '';
    return token;
  }

  isAuthenticated(): boolean {
    return !!this.getAuthToken();
  }

  setUserRole(role: string): void {
    this.userRole = role;
  }

  getUserRole(): string | null {
    return this.userRole;
  }

  setAccessCode(accessCode: string): void {
    sessionStorage.setItem('accessCode', accessCode);
  }

  getAccessCode(): string | null {
    const accessCode = sessionStorage.getItem('accessCode');
    return accessCode || null;
  }

  logout(): void {
    sessionStorage.removeItem('accessCode');
    sessionStorage.removeItem('authToken');
    this.cookieService.delete('authToken', '/');
    this.cookieService.delete('accessCode', '/');
    this.userRole = null;
  }
  getRoleFromBackend(): Observable<{
    success: boolean;
    data: { role: string; name: string };
  }> {
    const token = this.getAuthToken();

    // Pastikan token tersedia sebelum memanggil API
    if (!token) {
      throw new Error('No auth token found. User not authenticated.');
    }

    return this.http.get<{
      success: boolean;
      data: { role: string; name: string };
    }>(`${this.apiUrl}/user-role`, {
      headers: {
        Authorization: `Bearer ${token}`, // Kirim token JWT di header
      },
    });
  }
}
