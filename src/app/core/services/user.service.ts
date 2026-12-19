import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../environment/environment';


@Injectable({
  providedIn: 'root'
})
export class UserService {
  env = environment.apiBaseUrl;
  private apiUrl = this.env + `/users`;

  constructor(private http: HttpClient) { }

  getUsers(authToken: string): Observable<{data: any[]}> {
    return this.http.get<{data:any[]}>(this.apiUrl,      {
      headers: {
        Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
      },
    });
  }

  getUserById(id: string, authToken: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${id}`, {
      headers: {
        Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
      },
    });
  }

  createUser(userData: any): Observable<any> {
    return this.http.post<any>(this.apiUrl, userData);
  }

  updateUser(id: string, userData: any): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/${id}`, userData);
  }

  deleteUser(id: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/${id}`);
  }

  searchUsers(query: string): Observable<{data: any[]}> {
    return this.http.get<{data:any[]}>(`${this.apiUrl}/search?q=${query}`);
  }

  getCurrentUser(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/me`);
  }
}
