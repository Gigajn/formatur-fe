import { Operations, Portrait } from '../../../core/services/operations';
import { Component, DestroyRef, inject } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { firstValueFrom } from 'rxjs';
import { VoteService } from '../../../core/services/vote.service';
import { AuthService } from '../../../core/services/auth.service';

interface VoterElection {
  _id: string;
  name: string;
  status: 'PENDING' | 'ONGOING' | 'COMPLETED';
  startDate: string;
  endDate: string;
  hasVoted: boolean;
}

@Component({
  selector: 'app-vote-page',
  standalone: true,
  imports: [Portrait, RouterLink],
  templateUrl: './vote-page.component.html',
  styleUrls: ['../../../core/components/ballot.scss'],
})
export class VotePageComponent {
  private auth = inject(AuthService);
  private api = inject(Operations);
  private readonly route = inject(ActivatedRoute);
  private readonly destroyRef = inject(DestroyRef);
  private requestVersion = 0;
  electionId: string | null = this.route.snapshot.paramMap.get('id');
  elections: VoterElection[] = [];
  private destroyed = false;
  get remainingElections() {
    return this.elections.filter(
      (e) =>
        e._id !== this.electionId && !e.hasVoted && e.status !== 'COMPLETED',
    );
  }
  private vote = inject(VoteService);
  private router = inject(Router);
  poll: any;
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
    this.destroyed = true;
    window.clearTimeout(this.timer);
  }
  ngOnInit() {
    this.route.paramMap
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((params) => {
        this.electionId = params.get('id');
        window.clearTimeout(this.timer);
        this.poll = undefined;
        this.elections = [];
        this.selected = [];
        this.query = '';
        this.onlySelected = false;
        void this.load();
      });
  }

  private isCurrent(version: number) {
    return !this.destroyed && this.requestVersion === version;
  }

  private async loadRemaining(version: number) {
    try {
      const elections = await this.api.call<VoterElection[]>('/elections/mine');
      if (this.isCurrent(version)) this.elections = elections;
    } catch {
      // Keep the receipt and the link back to the list available.
    }
  }

  async load() {
    const version = ++this.requestVersion;
    this.busy = true;
    this.error = '';
    try {
      if (!this.electionId) {
        const elections =
          await this.api.call<VoterElection[]>('/elections/mine');
        if (this.isCurrent(version)) this.elections = elections;
        return;
      }
      const data = await this.api.call('/elections/mine/' + this.electionId);
      if (!this.isCurrent(version)) return;
      this.poll = data;
      window.clearTimeout(this.timer);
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
            this.selected = [];
            document
              .querySelectorAll('dialog[open]')
              .forEach((d) => (d as HTMLDialogElement).close());
            void this.loadRemaining(version);
          },
          Math.min(
            2147483647,
            Date.parse(data.endDate) - Date.parse(data.serverTime),
          ),
        );
      }
      if (data.hasVoted || data.status === 'COMPLETED') {
        this.selected = [];
        void this.loadRemaining(version);
      }
    } catch (err: any) {
      if (!this.isCurrent(version)) return;
      if (err.status === 401) return this.logout();
      this.error =
        err.status === 403
          ? 'Akun Anda tidak terdaftar pada pemilihan ini.'
          : 'Gagal memuat pemilihan. Coba lagi atau masuk kembali.';
    } finally {
      if (this.isCurrent(version)) this.busy = false;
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
    const version = this.requestVersion;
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
      if (!this.isCurrent(version)) return;
      window.clearTimeout(this.timer);
      this.poll = { ...this.poll, hasVoted: true, candidates: [] };
      this.selected = [];
      void this.loadRemaining(version);
    } catch (err: any) {
      if (!this.isCurrent(version)) return;
      if (err.status === 409) await this.load();
      else
        this.error =
          'Pengiriman belum terkonfirmasi. Perbarui halaman untuk memeriksa status suara.';
    } finally {
      if (this.isCurrent(version)) this.busy = false;
    }
  }
  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
