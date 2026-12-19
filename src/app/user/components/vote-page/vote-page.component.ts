import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { VoteService } from '../../../core/services/vote.service';
import { ElectionService } from '../../../core/services/election.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-vote-page',
  standalone: true,
  templateUrl: './vote-page.component.html',
  styleUrls: ['../../../core/components/ballot.scss'],
})
export class VotePageComponent {
  private auth = inject(AuthService);
  private api = inject(ElectionService);
  private vote = inject(VoteService);
  private router = inject(Router);
  poll: any;
  detail: any;
  selected: string[] = [];
  busy = false;
  error = '';

  ngOnInit() {
    this.load();
  }
  async load() {
    const code = this.auth.getAccessCode();
    if (!code) return this.logout();
    this.busy = true;
    this.error = '';
    try {
      const { data } = await firstValueFrom(
        this.api.getElectionData(code, this.auth.getAuthToken()),
      );
      this.poll = data;
      if (data.hasVoted || data.status === 'COMPLETED')
        await this.router.navigate(['/election-result', data._id]);
    } catch {
      this.error = 'Gagal memuat pemilihan. Coba lagi atau masuk kembali.';
    } finally {
      this.busy = false;
    }
  }
  toggle(id: string) {
    if (this.selected.includes(id))
      this.selected = this.selected.filter((value) => value !== id);
    else if (this.selected.length < this.poll.requiredVotes)
      this.selected = [...this.selected, id];
  }
  async send() {
    if (this.busy || this.selected.length !== this.poll.requiredVotes) return;
    this.busy = true;
    this.error = '';
    try {
      await firstValueFrom(
        this.vote.submitVote(
          this.selected,
          this.poll._id,
          this.auth.getAuthToken(),
        ),
      );
      await this.router.navigate(['/election-result', this.poll._id]);
    } catch (err: any) {
      if (err.status === 409) await this.load();
      else
        this.error =
          'Pengiriman belum terkonfirmasi. Perbarui halaman untuk memeriksa status suara.';
    } finally {
      this.busy = false;
    }
  }
  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
