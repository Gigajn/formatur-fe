import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root',
})
export class VoteService {
  private baseUrl = 'http://localhost:5000/api/v1'; // URL ke JSON Server

  constructor(private http: HttpClient) {}

  // Ambil daftar pemilihan
  getElections(): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/elections`);
  }

  // Ambil pemilihan berdasarkan ID
  getElectionById(electionId: string): Observable<any> {
    return this.http.get<any>(`${this.baseUrl}/elections/${electionId}`);
  }

  // Kirim suara ke server
  submitVote(candidateIds: {}, electionId: string, authToken:string): Observable<any> {
    return this.http.post<any>(
      `${this.baseUrl}/elections/${electionId}/vote`,
      { candidateIds },
      {
        headers: {
          Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
        },
      }
    );
  }
}
