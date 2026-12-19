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

  constructor(private http: HttpClient, private cookieService: CookieService) {}

  login(username: string, password: string): Observable<any> {
    return this.http.post(`${this.apiUrl}/login`, { identityNumber: username, password: password, accessCode: password });
  }

  setAuthToken(token: string): void {
    this.cookieService.set('authToken', token, 1, '/'); // Cookie expires in 1 day
  }

  getAuthToken(): string  {
    const token = this.cookieService.get('authToken');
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
    this.cookieService.set('accessCode', accessCode, 1, '/');
  }

  getAccessCode(): string | null {
    const accessCode = this.cookieService.get('accessCode');
    return accessCode || null;
  }

  logout(): void {
    this.cookieService.delete('authToken', '/');
    this.cookieService.delete('accessCode', '/');
    this.userRole = null;
  }
  getRoleFromBackend(): Observable<{ success: boolean; data: { role: string; name: string } }> {
    const token = this.getAuthToken();

    // Pastikan token tersedia sebelum memanggil API
    if (!token) {
      throw new Error('No auth token found. User not authenticated.');
    }

    return this.http.get<{ success: boolean; data: { role: string; name: string } }>(
      `${this.apiUrl}/user-role`,
      {
        headers: {
          Authorization: `Bearer ${token}`, // Kirim token JWT di header
        },
      }
    );
  }

}
