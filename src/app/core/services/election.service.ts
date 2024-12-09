import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { Election, Candidate } from '../models/election.model';

@Injectable({
  providedIn: 'root',
})
export class ElectionService {
  private apiUrl = 'http://localhost:5000/api/v1/elections';
  private currentElection = new BehaviorSubject<Election | null>(null);

  constructor(private http: HttpClient) {}

  // GET /elections
  getElections(): Observable<Election[]> {
    return this.http.get<Election[]>(this.apiUrl);
  }

  // POST /elections
  createElection(electionData: any, authToken: string): Observable<Election> {
    return this.http.post<Election>(this.apiUrl, electionData, {
      headers: {
        Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
      },
    });
  }

  // PATCH /elections/:id
  updateElection(
    id: string | null,
    data: any,
    authToken: string
  ): Observable<Election> {
    return this.http.patch<Election>(`${this.apiUrl}/${id}`, data, {
      headers: {
        Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
      },
    });
  }

  // GET /elections/:id
  getElection(id: string): Observable<Election> {
    return this.http.get<Election>(`${this.apiUrl}/${id}`);
  }

  // POST /elections/:id/vote
  submitVote(id: string, voteData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/${id}/vote`, voteData);
  }

  // POST /elections/:id/voters
  addVoters(id: string, voters: string[]): Observable<Election> {
    return this.http.post<Election>(`${this.apiUrl}/${id}/voters`, { voters });
  }

  // POST /elections/data
  getElectionStatus(accessCode: string): Observable<Election> {
    return this.http.post<Election>(`${this.apiUrl}/data`, { accessCode });
  }

  // POST /elections/data/:id
  getElectionById(id: string, authToken: string): Observable<Election> {
    return this.http.get<Election>(`${this.apiUrl}/${id}`, {
      headers: {
        Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
      },
    });
  }

  getElectionData(accessCode: string, authToken: string): Observable<any> {
    // return this.http.post('/api/v1/elections/data', { accessCode });
    console.log('token', authToken);

    return this.http.post<any>(
      `${this.apiUrl}/elections/data`,
      {
        accessCode: accessCode,
      },
      {
        headers: {
          Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
        },
      }
    );
  }

  // Metode untuk mengambil data pemilu berdasarkan ID
  getElectionDataById(electionId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/${electionId}`);
  }

  // Fungsi untuk menghapus kandidat berdasarkan electionId dan candidateId
  deleteCandidate(
    electionId: string,
    candidateId: string,
    authToken: string
  ): Observable<any> {
    return this.http.delete(
      `${this.apiUrl}/${electionId}/candidates/${candidateId}`,
      {
        headers: {
          Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
        },
      }
    );
  }

  // Mengirimkan data voters ke backend
  submitVoters(
    electionId: string,
    voters: any[],
    authToken: string
  ): Observable<any> {
    return this.http.post(
      `${this.apiUrl}/${electionId}/voters`,
      {
        voters: voters,
      },
      {
        headers: {
          Authorization: `Bearer ${authToken}`, // Kirim token JWT di header
        },
      }
    );
  }

  // getCurrentElection(): Observable<Election | null> {
  //   return this.currentElection.asObservable();
  // }

  // getElection(id: string): Observable<Election> {
  //   return this.http.get<Election>(`${this.apiUrl}/elections/${id}`);
  // }

  // addCandidate(electionId: string, candidate: Candidate): Observable<Election> {
  //   return this.http.post<Election>(`${this.apiUrl}/elections/${electionId}/candidates`, candidate);
  // }

  // deleteCandidate(electionId: string, candidateId: string): Observable<Election> {
  //   return this.http.delete<Election>(`${this.apiUrl}/elections/${electionId}/candidates/${candidateId}`);
  // }
}
