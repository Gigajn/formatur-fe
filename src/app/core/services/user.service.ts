import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';


@Injectable({
  providedIn: 'root'
})
export class UserService {
  private apiUrl = `http://localhost:5000/api/v1/users`;

  constructor(private http: HttpClient) { }

  getUsers(authToken: string): Observable<any[]> {
    return this.http.get<any[]>(this.apiUrl,      {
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

  searchUsers(query: string): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/search?q=${query}`);
  }

  getCurrentUser(): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/me`);
  }
}
