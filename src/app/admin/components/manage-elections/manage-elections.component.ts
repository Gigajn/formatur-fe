import { Component, HostListener, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/services/auth.service';
import { ElectionService } from '../../../core/services/election.service';
import { Operations, Portrait } from '../../../core/services/operations';

interface Candidate {
  _id?: string;
  name: string;
  vision?: string;
  mission?: string;
  number: number;
  branch?: string;
  photoId?: string;
}
interface Voter {
  eligible?: boolean;
  _id?: string;
  branch: string;
  ticket?: string;
  name: string;
  identityNumber: string;
}

interface ReusableAccount {
  _id: string;
  identityNumber: string;
  name: string;
  registered: boolean;
}

interface VoterSource {
  rosterVersion: string;
  _id: string;
  name: string;
  registered: number;
}

@Component({
  selector: 'app-manage-elections',
  standalone: true,
  imports: [FormsModule, RouterLink, Portrait],
  templateUrl: './manage-elections.component.html',
  styleUrls: [
    '../admin-dashboard/admin-dashboard.component.scss',
    './manage-elections.component.scss',
    './voter-credential.scss',
    './voter-library.scss',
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
  get completeCount() {
    return this.candidates.filter((c) => !this.missing(c)).length;
  }
  private draftVersion?: number;
  draftConflict = false;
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
  libraryMode: 'accounts' | 'sources' = 'accounts';
  libraryAccounts: ReusableAccount[] = [];
  librarySources: VoterSource[] = [];
  accountSearch = '';
  private appliedAccountSearch = '';
  accountOffset = 0;
  hasMoreAccounts = false;
  sourceId = '';

  openVoterLibrary(dialog: HTMLDialogElement, mode: 'accounts' | 'sources') {
    this.libraryMode = mode;
    this.accountSearch = this.appliedAccountSearch = '';
    this.accountOffset = 0;
    this.sourceId = '';
    this.libraryAccounts = [];
    this.librarySources = [];
    dialog.showModal();
    this.run(async () => {
      if (mode === 'sources') {
        await this.loadVoterSources();
      } else {
        await this.loadVoterAccounts(0);
      }
    });
  }

  private async loadVoterSources() {
    this.librarySources = await this.ops.call<VoterSource[]>(
      '/elections/' + this.id + '/voter-sources',
    );
  }

  private async loadVoterAccounts(offset: number) {
    const params = new URLSearchParams({
      q: this.appliedAccountSearch,
      offset: String(offset),
    });
    const page = await this.ops.call<{
      accounts: ReusableAccount[];
      hasMore: boolean;
    }>('/elections/' + this.id + '/voter-directory?' + params);
    this.libraryAccounts = page.accounts;
    this.hasMoreAccounts = page.hasMore;
    this.accountOffset = offset;
  }

  searchVoterAccounts() {
    this.run(async () => {
      this.appliedAccountSearch = this.accountSearch.trim();
      await this.loadVoterAccounts(0);
    });
  }

  changeAccountPage(offset: number) {
    this.run(() => this.loadVoterAccounts(offset));
  }

  reuseVoterAccounts(
    selection: { sourceId: string } | { accountIds: string[] },
  ) {
    this.run(async () => {
      const source =
        'sourceId' in selection
          ? this.librarySources.find((item) => item._id === selection.sourceId)
          : undefined;
      const body = source
        ? { ...selection, expectedVersion: source.rosterVersion }
        : selection;
      const result = await this.ops
        .call<{ added: number; skipped: number }>(
          '/elections/' + this.id + '/voters/reuse',
          body,
        )
        .catch(async (err) => {
          if (source && err.error?.reason === 'STALE_ROSTER') {
            this.sourceId = '';
            await this.loadVoterSources();
          }
          throw err;
        });
      await this.refreshVoters();
      if ('accountIds' in selection) {
        this.libraryAccounts = this.libraryAccounts.map((account) =>
          selection.accountIds.includes(account._id)
            ? { ...account, registered: true }
            : account,
        );
      }
      this.notice =
        result.added +
        ' pemilih ditambahkan. ' +
        result.skipped +
        ' sudah terdaftar dan dilewati.';
    });
  }

  exportVoterSource() {
    const source = this.librarySources.find(
      (item) => item._id === this.sourceId,
    );
    if (!source) return;
    this.run(async () => {
      const rows = await this.ops
        .call<Pick<Voter, 'identityNumber' | 'name' | 'branch'>[]>(
          '/elections/' +
            source._id +
            '/voter-roster?' +
            new URLSearchParams({ expectedVersion: source.rosterVersion }),
        )
        .catch(async (err) => {
          if (err.error?.reason === 'STALE_ROSTER') {
            this.sourceId = '';
            await this.loadVoterSources();
          }
          throw err;
        });
      const x = await import('../../excel');
      await x.download(
        'Daftar pemilih sumber',
        x.pemilih,
        rows.map((v) => [v.identityNumber, v.name, v.branch]),
      );
    });
  }
  filterBranch = '';
  search = '';
  importType = '';
  preview: string[][] = [];
  qr = '';
  ticket?: Voter;
  get voterBranches() {
    return [
      ...new Set(
        this.voters.map((voter) => voter.branch.trim()).filter(Boolean),
      ),
    ].sort((a, b) => a.localeCompare(b, 'id'));
  }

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
    // Komisariat terdaftar disimpan server saat pemilih ditambahkan.
    const { branches: _registeredBranches, ...settings } = this.draft;
    const candidates = this.candidates.map(({ _id, ...profile }) => profile);
    return JSON.stringify([settings, candidates]);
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
        this.draftVersion = row.version;
        this.candidates = row.candidates;
        this.voters = row.voters;
      } else {
        this.preset();
        this.generate();
      }
      this.saved = this.snapshot();
      this.draftConflict = false;
      this.ready = true;
    });
  }

  reloadDraft() {
    if (
      confirm(
        'Muat draf terbaru? Isian lokal yang belum tersimpan akan dibuang.',
      )
    )
      this.ngOnInit();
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
        version: this.draftVersion,
        startDate: new Date(this.draft.startDate + '+07:00').toISOString(),
        endDate: new Date(this.draft.endDate + '+07:00').toISOString(),
      };
      if (data.startDate >= data.endDate)
        throw new Error('Waktu selesai harus setelah waktu mulai.');
      if (this.id) {
        const submitted = [...this.candidates];
        try {
          const response = await firstValueFrom(
            this.api.updateElection(this.id, data, this.token),
          );
          const election = response['data'].election;
          this.draftVersion = election.version;
          submitted.forEach((candidate, index) => {
            candidate._id = election.candidates[index]._id;
          });
        } catch (err) {
          if (
            (err as { error?: { reason?: string } }).error?.reason ===
            'STALE_DRAFT'
          )
            this.draftConflict = true;
          throw err;
        }
        this.draftConflict = false;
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
  previewLabel(row: string[]) {
    return row
      .slice(0, this.importType === 'calon' ? 2 : 3)
      .filter(Boolean)
      .join(' · ');
  }
  private nextNumber() {
    return 1 + Math.max(0, ...this.candidates.map((c) => c.number));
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
      number: this.nextNumber(),
    });
  }
  upload(c: Candidate, field: HTMLInputElement) {
    const file = field.files?.[0];
    field.value = '';
    if (!file) return;
    this.run(async () => {
      c.photoId = await this.ops.upload(file);
      this.notice = 'Foto siap. Simpan draf untuk menerapkan perubahan.';
    });
  }
  async registerRows(rows: Voter[]) {
    if (!this.id) return;
    const { data } = await firstValueFrom(
      this.api.submitVoters(this.id, rows, this.token),
    );
    this.notice =
      data.added +
      ' pemilih ditambahkan. ' +
      data.skipped +
      ' sudah terdaftar dan dilewati.';
  }

  private async refreshVoters() {
    const data = await this.ops.call('/elections/' + this.id);
    this.voters = data.election.voters;
    if (this.filterBranch && !this.voterBranches.includes(this.filterBranch)) {
      this.filterBranch = '';
    }
  }
  register() {
    this.run(async () => {
      const submitted = { ...this.voter };
      await this.registerRows([submitted]);
      if (
        this.voter.name === submitted.name &&
        this.voter.identityNumber === submitted.identityNumber &&
        this.voter.branch === submitted.branch
      ) {
        this.voter = { name: '', identityNumber: '', branch: '' };
      }
      await this.refreshVoters();
    });
  }
  remove(v: Voter) {
    if (
      !confirm(
        'Cabut pendaftaran ' +
          v.name +
          '? Akun tetap dapat dipakai untuk pemilihan lain.',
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
      if (this.filterBranch && !this.voterBranches.includes(this.filterBranch))
        this.filterBranch = '';
    });
  }
  copyTicket(ticket: string) {
    this.run(async () => {
      try {
        await navigator.clipboard.writeText(ticket);
        this.notice = 'Kode masuk disalin.';
      } catch {
        this.error =
          'Kode belum tersalin. Pilih kode di daftar untuk menyalinnya secara manual.';
      }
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
            c.name,
            c.branch || '',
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
        candidate
          ? this.candidates.map((c) =>
              (c.name.trim() + '|' + (c.branch || '').trim()).toUpperCase(),
            )
          : [],
      );
      for (const [first, second] of rows) {
        const key = (candidate ? first + '|' + second : first).toUpperCase();
        if (ids.has(key))
          throw Error(
            candidate
              ? 'Nama dan komisariat calon ganda untuk ' + first
              : 'Username pemilih ganda untuk ' + second,
          );
        ids.add(key);
      }
      this.preview = rows;
      this.importType = candidate ? 'calon' : 'pemilih';
      dialog.showModal();
    });
  }
  applyImport(dialog: HTMLDialogElement) {
    dialog.close();
    this.run(async () => {
      if (this.importType === 'pemilih') {
        await this.registerRows(
          this.preview.map(([identityNumber, name, branch]) => ({
            identityNumber,
            name,
            branch,
          })),
        );
        this.preview = [];
        await this.refreshVoters();
      } else {
        if (this.candidates.length + this.preview.length > this.limit)
          throw Error(
            'Maksimal ' +
              this.limit +
              ' calon. Ubah jumlah calon terlebih dahulu.',
          );
        let number = this.nextNumber();
        for (const [name, branch, vision, mission] of this.preview) {
          this.candidates.push({
            number: number++,
            name,
            branch,
            vision,
            mission,
          });
        }
        this.notice =
          'Calon ditambahkan ke formulir. Unggah foto lalu simpan draf.';
      }
      this.preview = [];
    });
  }
}
