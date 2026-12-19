import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ElectionService } from '../../../core/services/election.service';
import { UserService } from '../../../core/services/user.service';

interface Candidate {
  name: string;
  identityNumber?: string;
  vision?: string;
  mission?: string;
  photoPath?: string;
  additionalInfo: { name: string; value: string }[];
}
interface Voter {
  _id: string;
  name: string;
  identityNumber: string;
}

@Component({
  selector: 'app-manage-elections',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './manage-elections.component.html',
  styleUrls: [
    '../admin-dashboard/admin-dashboard.component.scss',
    './manage-elections.component.scss',
  ],
})
export class ManageElectionsComponent {
  private api = inject(ElectionService);
  private users = inject(UserService);
  private router = inject(Router);
  private token = inject(AuthService).getAuthToken();
  id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  draft = {
    name: '',
    description: '',
    accessCode: '',
    requiredVotes: 1,
    startDate: '',
    endDate: '',
  };
  candidates: Candidate[] = [];
  voters: Voter[] = [];
  directory: Voter[] = [];
  voter = { name: '', identityNumber: '' };
  busy = false;
  ready = false;
  notice = '';
  error = '';

  localDate(value: string) {
    const date = new Date(value);
    return new Date(+date - date.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
  }

  async run(task: () => Promise<void>) {
    if (this.busy) return;
    this.busy = true;
    this.error = this.notice = '';
    try {
      await task();
    } catch (err: any) {
      this.error = err.error?.message || err.message || 'Gagal menyimpan data.';
    } finally {
      this.busy = false;
    }
  }

  ngOnInit() {
    this.run(async () => {
      if (this.id) {
        const response = await firstValueFrom(
          this.api.getElectionById(this.id, this.token),
        );
        const row = response['data'].election;
        if (row.status !== 'PENDING')
          throw new Error('Pemilihan sudah dikunci.');
        const {
          name,
          description,
          accessCode,
          requiredVotes,
          startDate,
          endDate,
        } = row;
        this.draft = {
          name,
          description,
          accessCode,
          requiredVotes,
          startDate: this.localDate(startDate),
          endDate: this.localDate(endDate),
        };
        this.candidates = row.candidates.map((c: Candidate) => ({
          ...c,
          additionalInfo: Array.isArray(c.additionalInfo)
            ? c.additionalInfo
            : [],
        }));
        const result = await firstValueFrom(this.users.getUsers(this.token));
        this.directory = result.data;
        const ids = new Set(row.voters);
        this.voters = this.directory.filter((v) => ids.has(v._id));
      } else this.generate();
      this.ready = true;
    });
  }

  generate() {
    this.draft.accessCode = crypto.randomUUID().slice(0, 8).toUpperCase();
  }
  save() {
    this.run(async () => {
      const data = {
        ...this.draft,
        candidates: this.candidates,
        startDate: new Date(this.draft.startDate).toISOString(),
        endDate: new Date(this.draft.endDate).toISOString(),
      };
      if (data.startDate >= data.endDate)
        throw new Error('Waktu selesai harus setelah waktu mulai.');
      if (this.id) {
        await firstValueFrom(
          this.api.updateElection(this.id, data, this.token),
        );
        this.notice = 'Draf tersimpan.';
      } else {
        const result = await firstValueFrom(
          this.api.createElection(data, this.token),
        );
        await this.router.navigate([
          '/admin/manage',
          result['data'].election._id,
        ]);
      }
    });
  }
  identify() {
    this.voter.name =
      this.directory.find((v) => v.identityNumber === this.voter.identityNumber)
        ?.name || '';
  }
  register() {
    this.run(async () => {
      if (!this.id) return;
      if (
        this.voters.some(
          (v) => v.identityNumber === this.voter.identityNumber.trim(),
        )
      )
        throw new Error('Pemilih sudah terdaftar.');
      await firstValueFrom(
        this.api.submitVoters(this.id, [this.voter], this.token),
      );
      this.voters.push({ ...this.voter, _id: '' });
      this.voter = { name: '', identityNumber: '' };
      this.notice = 'Pemilih terdaftar.';
    });
  }
}
