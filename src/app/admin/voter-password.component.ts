import { Component, inject, input, output } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Operations } from '../core/services/operations';

@Component({
  selector: 'app-voter-password',
  standalone: true,
  imports: [FormsModule],
  template: `
    <button type="button" (click)="dialog.showModal()">Ubah kata sandi</button>
    <dialog
      #dialog
      aria-label="Ubah kata sandi pemilih"
      (cancel)="cancel($event)"
      (close)="clear()"
    >
      <form #form="ngForm" (ngSubmit)="form.valid && save(dialog)">
        <h2>Ubah kata sandi</h2>
        <p>{{ voterName() }} · {{ username() }}</p>
        <p>
          Kata sandi baru berlaku untuk semua pemilihan akun ini. Pemilih perlu
          masuk kembali.
        </p>
        <label>
          Kata sandi baru
          <input
            name="password"
            type="password"
            autocomplete="new-password"
            required
            minlength="8"
            maxlength="72"
            [(ngModel)]="password"
            [readonly]="busy"
            autofocus
          />
        </label>
        @if (error) {
          <p role="alert">{{ error }}</p>
        }
        <div class="actions">
          <button type="button" [disabled]="busy" (click)="dialog.close()">
            Batal
          </button>
          <button type="submit" [disabled]="busy || form.invalid">
            {{ busy ? 'Menyimpan…' : 'Simpan kata sandi' }}
          </button>
        </div>
      </form>
    </dialog>
  `,
  styles: [
    `
      dialog {
        width: min(26rem, calc(100% - 2rem));
        border: 1px solid #d7c5c8;
        border-radius: 1rem;
        padding: 1.25rem;
        color: #38212a;
        background: #fffafa;
      }
      dialog::backdrop {
        background: #2c101980;
      }
      form,
      label {
        display: grid;
        gap: 0.65rem;
      }
      p,
      h2 {
        margin: 0;
      }
      input {
        min-width: 0;
        width: 100%;
        padding: 0.6rem;
        border: 1px solid #d7c5c8;
        border-radius: 0.5rem;
      }
      .actions {
        display: flex;
        flex-wrap: wrap;
        justify-content: flex-end;
        gap: 0.5rem;
      }
    `,
  ],
})
export class VoterPasswordComponent {
  readonly electionId = input.required<string>();
  readonly voterId = input.required<string>();
  readonly voterName = input.required<string>();
  readonly username = input.required<string>();
  readonly changed = output<void>();
  private readonly ops = inject(Operations);

  password = '';
  error = '';
  busy = false;

  cancel(event: Event) {
    if (this.busy) event.preventDefault();
  }

  clear() {
    this.password = '';
    this.error = '';
  }

  async save(dialog: HTMLDialogElement) {
    if (this.busy) return;
    this.busy = true;
    this.error = '';
    try {
      await this.ops.call(
        '/elections/' +
          this.electionId() +
          '/voters/' +
          this.voterId() +
          '/password',
        { password: this.password },
        'PATCH',
      );
      this.clear();
      dialog.close();
      this.changed.emit();
    } catch (error) {
      const response = error as { error?: { message?: string } };
      this.error =
        response.error?.message || 'Kata sandi belum dapat disimpan.';
    } finally {
      this.busy = false;
    }
  }
}
