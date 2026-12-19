import { Component, HostListener, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ElectionService } from '../../../core/services/election.service';
import { Operations, Portrait } from '../../../core/services/operations';

interface Candidate {
  name: string;
  identityNumber?: string;
  vision?: string;
  mission?: string;
  number: number;
  nbm?: string;
  branch?: string;
  campus?: string;
  leadership?: string;
  training?: string;
  verified: boolean;
  photoId?: string;
  additionalInfo: { name: string; value: string }[];
}
interface Voter {
  _id?: string;
  branch: string;
  ticket?: string;
  name: string;
  identityNumber: string;
}

@Component({
  selector: 'app-manage-elections',
  standalone: true,
  imports: [FormsModule, RouterLink, Portrait],
  templateUrl: './manage-elections.component.html',
  styleUrls: [
    '../admin-dashboard/admin-dashboard.component.scss',
    './manage-elections.component.scss',
  ],
})
export class ManageElectionsComponent {
  private api = inject(ElectionService);
  ops = inject(Operations);
  private router = inject(Router);
  private token = inject(AuthService).getAuthToken();
  id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  tab =
    inject(ActivatedRoute).snapshot.queryParamMap.get('tab') === 'pemilih' &&
    this.id
      ? 3
      : 1;
  switchTab(n: number) {
    this.tab = n;
    this.notice = this.error = '';
    window.scrollTo(0, 0);
  }
  missing(c: Candidate) {
    const fields = [
      !c.name.trim() ? 'nama' : '',
      !c.photoId ? 'foto' : '',
      !c.branch?.trim() ? 'komisariat' : '',
      !c.vision?.trim() ? 'visi' : '',
      !c.mission?.trim() ? 'misi' : '',
    ];
    return (this.draft.kind === 'CUSTOM' ? fields.slice(0, 1) : fields)
      .filter(Boolean)
      .join(', ');
  }
  get limit() {
    return this.draft.candidateTotal || 0;
  }
  preset() {
    const d = this.draft;
    d.name =
      d.kind === 'CHAIR'
        ? 'Pemilihan Ketua Umum'
        : d.kind === 'FORMATION'
          ? 'Pemilihan Formatur'
          : '';
    d.candidateTotal =
      d.kind === 'CHAIR'
        ? 2
        : d.kind === 'FORMATION'
          ? 20
          : Math.max(1, this.candidates.length);
    d.seats = d.requiredVotes = d.kind === 'FORMATION' ? 12 : 1;
  }
  get verified() {
    return this.candidates.filter(
      (c) =>
        c.verified &&
        (this.draft.kind === 'CUSTOM' ||
          (c.photoId &&
            c.name.trim() &&
            c.branch?.trim() &&
            c.vision?.trim() &&
            c.mission?.trim())),
    ).length;
  }
  draft = {
    kind: 'CHAIR',
    candidateTotal: 2,
    name: '',
    description: '',
    accessCode: '',
    requiredVotes: 1,
    seats: 1,
    organization: 'PC IMM Djazman Al-Kindi Yogyakarta',
    chair: '',
    venue: '',
    branches: [] as string[],
    startDate: '',
    endDate: '',
  };
  candidates: Candidate[] = [];
  voters: Voter[] = [];
  branchName = '';
  filterBranch = '';
  search = '';
  importType = '';
  preview: string[][] = [];
  qr = '';
  ticket?: Voter;
  get filtered() {
    return this.voters.filter(
      (v) =>
        (!this.filterBranch || v.branch === this.filterBranch) &&
        (v.name + ' ' + v.identityNumber)
          .toLowerCase()
          .includes(this.search.toLowerCase()),
    );
  }
  voter = { name: '', identityNumber: '', branch: '' };
  busy = false;
  ready = false;
  notice = '';
  error = '';

  localDate(value: string) {
    const date = new Date(value);
    return new Date(+date + 7 * 3600000).toISOString().slice(0, 16);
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

  private saved = '';
  private snapshot() {
    return JSON.stringify([this.draft, this.candidates]);
  }
  get dirty() {
    return this.ready && this.snapshot() !== this.saved;
  }
  canLeave() {
    return (
      !this.dirty || confirm('Perubahan draf belum disimpan. Tetap keluar?')
    );
  }
  @HostListener('window:beforeunload', ['$event'])
  beforeUnload(event: BeforeUnloadEvent) {
    if (this.dirty) event.preventDefault();
  }
  removeCandidate(index: number) {
    if (!this.candidates[index].name || confirm('Hapus calon ini dari draf?'))
      this.candidates.splice(index, 1);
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
          kind: row.kind,
          candidateTotal:
            row.candidateTotal ??
            Math.max(1, row.candidates.length, row.requiredVotes, row.seats),
          name,
          description,
          accessCode,
          requiredVotes,
          venue: row.venue,
          chair: row.chair,
          seats: row.seats,
          organization: row.organization,
          branches: row.branches,
          startDate: this.localDate(startDate),
          endDate: this.localDate(endDate),
        };
        this.candidates = row.candidates.map((c: Candidate) => ({
          ...c,
          additionalInfo: Array.isArray(c.additionalInfo)
            ? c.additionalInfo
            : [],
        }));
        this.voters = row.voters;
      } else {
        this.preset();
        this.generate();
      }
      this.saved = this.snapshot();
      this.ready = true;
    });
  }

  generate() {
    this.draft.accessCode = crypto.randomUUID().slice(0, 8).toUpperCase();
  }
  save() {
    this.run(async () => {
      if (
        this.candidates.length > this.limit ||
        this.draft.requiredVotes > this.limit ||
        this.draft.seats > this.limit
      )
        throw Error('Periksa jumlah calon, kursi dan pilihan.');
      const snapshot = this.snapshot();
      const data = {
        ...this.draft,
        candidates: this.candidates,
        startDate: new Date(this.draft.startDate + '+07:00').toISOString(),
        endDate: new Date(this.draft.endDate + '+07:00').toISOString(),
      };
      if (data.startDate >= data.endDate)
        throw new Error('Waktu selesai harus setelah waktu mulai.');
      if (this.id) {
        await firstValueFrom(
          this.api.updateElection(this.id, data, this.token),
        );
        this.saved = snapshot;
        this.notice = 'Draf tersimpan.';
      } else {
        const result = await firstValueFrom(
          this.api.createElection(data, this.token),
        );
        this.saved = snapshot;
        await this.router.navigate([
          '/admin/manage',
          result['data'].election._id,
        ]);
      }
    });
  }
  addBranch() {
    const name = this.branchName.trim();
    if (name && !this.draft.branches.includes(name))
      this.draft.branches.push(name);
    this.branchName = '';
  }
  inUse(name: string) {
    return [...this.voters, ...this.candidates].some((x) => x.branch === name);
  }
  addCandidate() {
    setTimeout(() => {
      const row = document.querySelector<HTMLDetailsElement>(
        'details.person:last-of-type',
      );
      if (row) {
        row.open = true;
        row.querySelector<HTMLInputElement>('input[name^=candidate]')?.focus();
      }
    }, 80);

    this.candidates.push({
      name: '',
      verified: false,
      number: 1 + Math.max(0, ...this.candidates.map((x) => x.number || 0)),
      additionalInfo: [],
    });
  }
  upload(c: Candidate, field: HTMLInputElement) {
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    this.run(async () => {
      c.photoId = await this.ops.upload(file);
      c.verified = false;
      this.notice = 'Foto siap. Simpan draf untuk menerapkan perubahan.';
    });
  }
  async registerRows(rows: Voter[]) {
    if (!this.id) return;
    await firstValueFrom(this.api.submitVoters(this.id, rows, this.token));
    const data = await this.ops.call('/elections/' + this.id);
    this.voters = data.election.voters;
    this.draft.branches = [
      ...new Set([...this.draft.branches, ...data.election.branches]),
    ];
    this.notice = rows.length + ' pemilih terdaftar.';
    this.voter = { name: '', identityNumber: '', branch: '' };
  }
  register() {
    this.run(() => this.registerRows([this.voter]));
  }
  remove(v: Voter) {
    if (
      !confirm(
        'Cabut pendaftaran ' + v.name + '? Kode pribadi akan dinonaktifkan.',
      )
    )
      return;
    this.run(async () => {
      await this.ops.call(
        '/elections/' + this.id + '/voters/' + v._id,
        undefined,
        'DELETE',
      );
      this.voters = this.voters.filter((x) => x !== v);
    });
  }
  showTicket(v: Voter, dialog: HTMLDialogElement) {
    this.run(async () => {
      this.ticket = v;
      const QR = await import('qrcode');
      this.qr = await QR.default.toDataURL(
        location.origin + '/login#' + v.ticket,
        {
          width: 256,
        },
      );
      dialog.showModal();
    });
  }
  export(candidate: boolean, template = false) {
    this.run(async () => {
      const x = await import('../../excel');
      const rows = candidate
        ? this.candidates.map((c) => [
            c.number,
            c.name,
            c.identityNumber || '',
            c.nbm || '',
            c.branch || '',
            c.campus || '',
            c.leadership || '',
            c.training || '',
            c.vision || '',
            c.mission || '',
          ])
        : this.voters.map((v) => [v.identityNumber, v.name, v.branch]);
      await x.download(
        (template ? 'Templat ' : '') + (candidate ? 'Calon' : 'Pemilih'),
        candidate ? x.calon : x.pemilih,
        template ? [] : rows,
      );
    });
  }
  read(field: HTMLInputElement, candidate: boolean, dialog: HTMLDialogElement) {
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    this.run(async () => {
      const rows = await (await import('../../excel')).parse(file, candidate);
      const ids = new Set(
        (candidate ? this.candidates : this.voters).map((c) =>
          (
            c.identityNumber?.trim() ||
            c.name.trim() + '|' + (c.branch || '').trim()
          ).toUpperCase(),
        ),
      );
      const numbers = new Set(this.candidates.map((c) => c.number));
      for (const row of rows) {
        const id = (
          row[candidate ? 2 : 0] || row[1] + '|' + row[4]
        ).toUpperCase();
        if (ids.has(id) || (candidate && numbers.has(Number(row[0]))))
          throw Error('Duplikasi identitas atau nomor urut untuk ' + row[1]);
        ids.add(id);
        numbers.add(Number(row[0]));
      }
      this.preview = rows;
      this.importType = candidate ? 'calon' : 'pemilih';
      dialog.showModal();
    });
  }
  applyImport(dialog: HTMLDialogElement) {
    dialog.close();
    this.run(async () => {
      if (this.importType === 'pemilih')
        await this.registerRows(
          this.preview.map(([identityNumber, name, branch]) => ({
            identityNumber,
            name,
            branch,
          })),
        );
      else {
        if (this.candidates.length + this.preview.length > this.limit)
          throw Error(
            'Maksimal ' +
              this.limit +
              ' calon. Ubah jumlah calon terlebih dahulu.',
          );
        for (const [
          n,
          name,
          identityNumber,
          nbm,
          branch,
          campus,
          leadership,
          training,
          vision,
          mission,
        ] of this.preview) {
          if (branch && !this.draft.branches.includes(branch))
            this.draft.branches.push(branch);
          this.candidates.push({
            number: Number(n),
            name,
            identityNumber,
            nbm,
            branch,
            campus,
            leadership,
            training,
            vision,
            mission,
            verified: false,
            additionalInfo: [],
          });
        }
        this.notice =
          'Calon ditambahkan ke formulir. Verifikasi lalu simpan draf.';
      }
      this.preview = [];
    });
  }
}
