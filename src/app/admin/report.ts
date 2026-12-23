import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Operations } from '../core/services/operations';
import { VoterPasswordComponent } from './voter-password.component';

interface Candidate {
  number: number;
  name: string;
  voteCount: number;
  branch: string;
}
interface Voter {
  _id: string;
  canEditPassword?: boolean;
  identityNumber: string;
  name: string;
  branch: string;
  hasVoted: boolean;
  ticket: string | null;
}
interface Election {
  name: string;
  seats: number;
  organization: string;
  venue: string;
  chair: string;
  status: string;
  participants: number;
  candidates: Candidate[];
  voters: Voter[];
  startDate: string;
  endDate: string;
  requiredVotes: number;
}
@Component({
  standalone: true,
  imports: [RouterLink, FormsModule, DatePipe, VoterPasswordComponent],
  styleUrls: [
    './components/admin-dashboard/admin-dashboard.component.scss',
    './report.scss',
  ],
  templateUrl: './report.html',
})
export class Report {
  private ops = inject(Operations);
  readonly id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  poll?: Election;
  rows: (Candidate & { rank: number; label: string })[] = [];
  busy = false;
  paused = false;
  stage = false;
  error = '';
  passwordNotice = '';
  updated?: Date;
  query = '';
  qr = '';
  ticket?: Voter;
  timer?: number;
  ngOnInit() {
    this.refresh();
    this.timer = window.setInterval(() => {
      if (!this.paused && !document.hidden && !this.ticket) this.refresh();
    }, 15000);
  }
  ngOnDestroy() {
    clearInterval(this.timer);
  }
  async refresh() {
    if (this.busy) return;
    this.busy = true;
    try {
      const { election: p } = await this.ops.call<{ election: Election }>(
        '/elections/' + this.id,
      );
      this.poll = p;
      this.updated = new Date();
      this.error = '';
      const sorted = p.candidates.sort(
        (a, b) => b.voteCount - a.voteCount || a.number - b.number,
      );
      this.rows = sorted.map((c) => {
        const rank = 1 + sorted.filter((x) => x.voteCount > c.voteCount).length;
        const last = sorted.filter((x) => x.voteCount >= c.voteCount).length;
        const label = !p.participants
          ? 'Belum ada suara'
          : rank > p.seats
            ? 'Di luar kursi'
            : last > p.seats
              ? 'Seri · keputusan panitia'
              : p.status === 'COMPLETED'
                ? 'Masuk kuota'
                : 'Sementara';
        return { ...c, rank, label };
      });
    } catch (e: any) {
      this.error = 'Data gagal diperbarui. Periksa koneksi dan sesi Anda.';
      if ([401, 403, 404].includes(e.status)) {
        this.poll = undefined;
        this.rows = [];
        this.paused = true;
      }
    } finally {
      this.busy = false;
    }
  }
  get matches() {
    return (
      this.poll?.voters.filter((v) =>
        (v.name + ' ' + v.branch)
          .toLowerCase()
          .includes(this.query.toLowerCase()),
      ) ?? []
    );
  }
  passwordChanged(voter: Voter) {
    voter.ticket = null;
    this.passwordNotice = 'Kata sandi pemilih berhasil diubah.';
  }

  async show(v: Voter, d: HTMLDialogElement) {
    this.ticket = v;
    try {
      this.qr = await (
        await import('qrcode')
      ).default.toDataURL(location.origin + '/login#' + v.ticket, {
        width: 256,
      });
      d.showModal();
    } catch {
      this.ticket = undefined;
      this.error = 'QR gagal dimuat.';
    }
  }
  async excel() {
    await (
      await import('./excel')
    ).download(
      'Rekap',
      [
        'Pemilihan',
        'Status',
        'Peringkat',
        'Nomor',
        'Nama',
        'Komisariat',
        'Suara',
        'Catatan',
      ],
      this.rows.map((c) => [
        this.poll!.name,
        this.poll!.status,
        c.rank,
        c.number,
        c.name,
        c.branch,
        c.voteCount,
        c.label,
      ]),
    );
  }
  print() {
    window.print();
  }
}
