import { Component, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent {
  private auth = inject(AuthService);
  private router = inject(Router);
  reveal = false;
  paused = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  constructor() {
    inject(ActivatedRoute)
      .fragment.pipe(takeUntilDestroyed())
      .subscribe((fragment) => {
        const ticket = fragment || location.hash.slice(1);
        if (/^[A-F0-9]{16}$/.test(ticket)) {
          this.password = ticket;
          history.replaceState(history.state, '', location.pathname);
        }
      });
  }
  username = '';
  password = '';
  errorMessage = '';
  isLoading = false;

  async onLogin() {
    if (this.isLoading) return;
    this.isLoading = true;
    this.errorMessage = '';
    try {
      const { data } = await firstValueFrom(
        this.auth.login(this.username.trim(), this.password),
      );
      this.auth.logout();
      this.auth.setAuthToken(data.token);
      this.auth.setUserRole(data.user.role);
      if (data.user.role === 'USER') this.auth.setAccessCode(this.password);
      await this.router.navigate([
        data.user.role === 'USER' ? '/user' : '/admin',
      ]);
    } catch (error: any) {
      this.errorMessage =
        error.status === 401
          ? 'Identitas atau kode masuk tidak sesuai.'
          : error.status === 429
            ? 'Terlalu banyak percobaan. Coba lagi nanti.'
            : 'Server tidak dapat dihubungi.';
    } finally {
      this.isLoading = false;
    }
  }
}
