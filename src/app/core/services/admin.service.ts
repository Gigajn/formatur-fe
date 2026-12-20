import { environment } from '../environment/environment';
import { AuthService } from './auth.service';
import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';

export type Status = 'PENDING' | 'ONGOING' | 'COMPLETED';
export interface Poll {
  candidateTotal: number;
  requiredVotes: number;
  _id: string;
  name: string;
  creator: { name: string } | null;
  startDate: string;
  endDate: string;
  registered: number;
  participants: number;
  candidates: { name: string; voteCount: number }[];
  status: Status;
}
export interface Admin {
  _id: string;
  name: string;
  identityNumber: string;
  lastLogin?: string;
}

@Injectable({ providedIn: 'root' })
export class AdminDashboardService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private api = environment.apiBaseUrl;
  private get options() {
    return { headers: { Authorization: 'Bearer ' + this.auth.getAuthToken() } };
  }
  getElections() {
    return this.http.get<{
      data: {
        elections: Poll[];
        serverTime: string | null;
        startedVoterAccounts: number;
      };
    }>(this.api + '/elections', this.options);
  }
  changeStatus(id: string, status: Status) {
    return this.http.patch(
      this.api + '/elections/' + id + '/status',
      { status },
      this.options,
    );
  }
  deleteElection(id: string) {
    return this.http.delete(this.api + '/elections/' + id, this.options);
  }
  admins() {
    return this.http.get<{ data: Admin[] }>(
      this.api + '/auth/admins',
      this.options,
    );
  }
  createAdmin(data: {
    name: string;
    identityNumber: string;
    password: string;
  }) {
    return this.http.post(
      this.api + '/auth/admin/create',
      { ...data, role: 'ADMIN' },
      this.options,
    );
  }
  disable(id: string) {
    return this.http.delete(this.api + '/auth/admins/' + id, this.options);
  }
}
