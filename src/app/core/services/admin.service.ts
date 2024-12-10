import { environment } from './../environment/environment';
import { AuthService } from './auth.service';
import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class AdminDashboardService {
  env = environment.apiBaseUrl;
  private apiUrl = this.env + '/elections'; // Base API URL

  constructor(private http: HttpClient, private AuthService: AuthService) {}

  /**
   * Mendapatkan data pengguna saat ini
   * @returns Observable berisi data user
   */
  getUserData(): Observable<any> {
    return this.http.get(`${this.apiUrl}/me`);
  }

  /**
   * Mendapatkan daftar acara berdasarkan role user
   * @param userRole Role user (ADMIN atau SUPERADMIN)
   * @returns Observable berisi daftar acara
   */
  getElections(): Observable<any> {
    const token = this.AuthService.getAuthToken();

    if (!token) {
      throw new Error('No auth token found. User not authenticated.');
    }

    const headers = {
      Authorization: `Bearer ${token}`,
    };

    return this.http.get(`${this.apiUrl}`, { headers });
  }

  // Delete election
  deleteElection(id: string, authToken: string): Observable<any> {
    return this.http.delete(`${this.apiUrl}/${id}`, {
      headers: {
        Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
      },
    });
  }
}
