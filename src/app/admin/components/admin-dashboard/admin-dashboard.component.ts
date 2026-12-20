import { Operations } from '../../../core/services/operations';
import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { firstValueFrom, Observable } from 'rxjs';
import {
  AdminDashboardService,
  Poll,
  Admin,
  Status,
} from '../../../core/services/admin.service';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: [
    './admin-dashboard.component.scss',
    './admin-dashboard-header.scss',
  ],
})
export class AdminDashboardComponent {
  private ops = inject(Operations);
  menuOpen = false;

  closeMenu(toggle: HTMLButtonElement) {
    if (!this.menuOpen) return;
    this.menuOpen = false;
    toggle.focus();
  }
  history: { time: string; actor: string; action: string; election: string }[] =
    [];
  current = '';
  password = '';
  passwordError = '';
  async audit(dialog: HTMLDialogElement) {
    try {
      this.history = await this.ops.call('/elections/audit');
      dialog.showModal();
    } catch {
      this.error = 'Gagal memuat riwayat.';
    }
  }
  async changePassword() {
    if (this.busy) return;
    this.busy = true;
    try {
      await this.ops.call('/auth/password', {
        current: this.current,
        password: this.password,
      });
      this.logout();
    } catch (e: any) {
      this.passwordError = e.error?.message || 'Gagal mengubah kata sandi.';
    } finally {
      this.busy = false;
    }
  }
  private api = inject(AdminDashboardService);
  private auth = inject(AuthService);
  private router = inject(Router);
  profile = { name: '', role: '' };
  polls: Poll[] = [];
  admins: Admin[] = [];
  account = { name: '', identityNumber: '', password: '' };
  labels = { PENDING: 'Draf', ONGOING: 'Berlangsung', COMPLETED: 'Selesai' };
  filter: Status | '' = '';
  query = '';
  team = false;
  busy = false;
  error = '';
  notice = '';
  expanded = '';
  completedEdit = {
    name: '',
    description: '',
    organization: '',
    venue: '',
    chair: '',
  };
  completedTarget?: Poll;
  completedError = '';
  confirmation = '';

  async openCompletedEdit(poll: Poll, dialog: HTMLDialogElement) {
    if (this.busy) return;
    this.busy = true;
    this.error = this.completedError = '';
    try {
      const { election } = await this.ops.call('/elections/' + poll._id);
      const { name, description, organization, venue, chair } = election;
      this.completedEdit = {
        name,
        description: description || '',
        organization,
        venue,
        chair,
      };
      this.completedTarget = poll;
      dialog.showModal();
    } catch (err: any) {
      this.error = err.error?.message || 'Gagal membuka informasi pemilihan.';
    } finally {
      this.busy = false;
    }
  }

  openCompletedDelete(poll: Poll, dialog: HTMLDialogElement) {
    this.completedTarget = poll;
    this.completedError = this.confirmation = '';
    dialog.showModal();
  }

  async applyCompleted(dialog: HTMLDialogElement, deleting: boolean) {
    if (this.busy || !this.completedTarget) return;
    const path = '/elections/' + this.completedTarget._id + '/completed';
    this.busy = true;
    this.completedError = '';
    try {
      if (deleting) {
        await this.ops.call(
          path,
          { confirmation: this.confirmation },
          'DELETE',
        );
      } else {
        await this.ops.call(path, this.completedEdit, 'PATCH');
      }
      dialog.close();
    } catch (err: any) {
      this.completedError = err.error?.message || 'Perubahan gagal disimpan.';
      return;
    } finally {
      this.busy = false;
    }
    await this.load();
    this.notice = deleting
      ? 'Pemilihan dihapus.'
      : 'Informasi pemilihan diperbarui.';
  }

  ngOnInit() {
    this.load();
  }

  get visible() {
    return this.polls.filter(
      (p) =>
        (!this.filter || p.status === this.filter) &&
        p.name.toLowerCase().includes(this.query.trim().toLowerCase()),
    );
  }
  statusLabel(p: Poll) {
    if (p.status !== 'ONGOING') return this.labels[p.status];
    return Date.now() < Date.parse(p.startDate)
      ? 'Terjadwal'
      : Date.now() >= Date.parse(p.endDate)
        ? 'Waktu habis · tutup rekap'
        : 'Berlangsung';
  }
  get active() {
    return this.polls.filter((p) => this.statusLabel(p) === 'Berlangsung')
      .length;
  }
  get votes() {
    return this.polls.reduce((total, p) => total + p.participants, 0);
  }
  get registered() {
    return this.polls.reduce((total, p) => total + p.registered, 0);
  }
  percent(count: number, total: number) {
    return total ? Math.round((count * 100) / total) : 0;
  }

  async load(team = this.team, action?: Observable<unknown>) {
    if (this.busy) return;
    this.busy = true;
    this.team = team;
    this.error = this.notice = '';
    try {
      if (action) {
        await firstValueFrom(action);
        this.notice = 'Perubahan tersimpan.';
        this.account = { name: '', identityNumber: '', password: '' };
      }
      if (!this.profile.role)
        this.profile = (
          await firstValueFrom(this.auth.getRoleFromBackend())
        ).data;
      if (team) this.admins = (await firstValueFrom(this.api.admins())).data;
      else
        this.polls = (
          await firstValueFrom(this.api.getElections())
        ).data.elections;
    } catch (err: any) {
      if (err.status === 401) this.logout();
      this.error = err.error?.message || 'Gagal memuat data. Coba lagi.';
    } finally {
      this.busy = false;
    }
  }
  change(p: Poll, status: 'ONGOING' | 'COMPLETED') {
    const prompt =
      status === 'ONGOING'
        ? 'Buka pemilihan dan kunci daftar kandidat serta pemilih'
        : 'Tutup pemilihan secara permanen';
    if (confirm(prompt + ' “' + p.name + '”?'))
      this.load(false, this.api.changeStatus(p._id, status));
  }
  remove(p: Poll) {
    if (confirm('Hapus draf “' + p.name + '” secara permanen?'))
      this.load(false, this.api.deleteElection(p._id));
  }
  create() {
    this.load(true, this.api.createAdmin(this.account));
  }
  disable(a: Admin) {
    if (
      confirm(
        'Nonaktifkan akses ' +
          a.name +
          '? Pemilihan miliknya tetap dapat dikelola superadmin.',
      )
    )
      this.load(true, this.api.disable(a._id));
  }
  logout() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
