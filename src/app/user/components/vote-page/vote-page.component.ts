import { Portrait } from '../../../core/services/operations';
import { Component, inject } from '@angular/core';
import { Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { VoteService } from '../../../core/services/vote.service';
import { ElectionService } from '../../../core/services/election.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-vote-page',
  standalone: true,
  imports: [Portrait],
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
  query = '';
  onlySelected = false;
  get visible() {
    return (this.poll?.candidates || []).filter(
      (c: any) =>
        (!this.onlySelected || this.selected.includes(c._id)) &&
        [c.name, c.branch, c.number]
          .join(' ')
          .toLowerCase()
          .includes(this.query.trim().toLowerCase()),
    );
  }
  selected: string[] = [];
  busy = false;
  error = '';

  timer?: number;
  schedule(value: string) {
    return new Date(value).toLocaleString('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Jakarta',
    });
  }
  ngOnDestroy() {
    window.clearTimeout(this.timer);
  }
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
      this.ngOnDestroy();
      if (
        !data.hasVoted &&
        data.status === 'ONGOING' &&
        Date.parse(data.endDate) - Date.parse(data.serverTime) < 2147483647
      ) {
        this.timer = window.setTimeout(
          () => {
            this.poll = {
              ...data,
              status: 'COMPLETED',
              candidates: [],
              hasVoted: this.poll.hasVoted,
            };
            this.detail = null;
            this.selected = [];
            document
              .querySelectorAll('dialog[open]')
              .forEach((d) => (d as HTMLDialogElement).close());
          },
          Math.min(
            2147483647,
            Date.parse(data.endDate) - Date.parse(data.serverTime),
          ),
        );
      }
      if (data.hasVoted || data.status === 'COMPLETED') this.selected = [];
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
      this.ngOnDestroy();
      this.poll = { ...this.poll, hasVoted: true, candidates: [] };
      this.selected = [];
      this.detail = null;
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
