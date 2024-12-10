import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  username: string = '';
  password: string = '';
  errorMessage: string = '';
  isLoading: boolean = false;
  isDarkMode = false;

  constructor(private authService: AuthService, private router: Router) {}

  ngOnInit(): void {
    // Ambil preferensi tema dari localStorage
    const savedTheme = localStorage.getItem('isDarkMode');

    this.isDarkMode = savedTheme === 'true';

    // Cek apakah ada authToken di cookie
    const authToken = this.authService.getAuthToken();

    if (authToken) {
      // Jika token ada, verifikasi dengan backend
      // this.authService.setAuthToken(authToken);
      // this.redirectToRoleBasedPage();
    }
  }

  onLogin(): void {
    // Input validation
    if (!this.username || !this.password) {
      this.errorMessage = 'Please enter both Identity Number and password';
      return;
    }

    // Start loading
    this.isLoading = true;
    this.errorMessage = '';

    // Call login service
    this.authService.login(this.username, this.password).subscribe({
      next: (response) => {
        // Store authentication details
        this.authService.setAuthToken(response.data.token);

        // Call backend to fetch user role
        this.authService.getRoleFromBackend().subscribe({
          next: (roleResponse) => {
            const role = roleResponse.data.role;

            // Set user role in auth service
            this.authService.setUserRole(role);

            // Navigate based on role
            if (role === 'SUPERADMIN' || role === 'ADMIN') {
              this.router.navigate(['/admin']);
            } else if (role === 'USER') {
              this.authService.setAccessCode(this.password);

              this.router.navigate(['/user']),
                {
                  queryParams: { accessCode: this.password },
                };
            } else {
              this.router.navigate(['/unauthorized']);
            }

            this.isLoading = false;
          },
          error: (error) => {
            this.errorMessage =
              error.error?.message || 'Failed to retrieve user role.';
            this.isLoading = false;
          },
        });
      },
      error: (error) => {
        // Handle login error
        this.errorMessage =
          error.error?.message || 'Login failed. Please try again.';
        this.isLoading = false;
      },
    });
  }

  // Redirect based on role
  redirectToRoleBasedPage(): void {
    // Retrieve role from auth service
    this.authService.getRoleFromBackend().subscribe({
      next: (roleResponse) => {
        const role = roleResponse.data.role;

        // Set user role in auth service
        this.authService.setUserRole(role);

        if (role === 'SUPERADMIN' || role === 'ADMIN') {
          this.router.navigate(['/admin']);
        } else if (role === 'USER') {
          this.router.navigate(['/user'], {
            // queryParams: { accessCode: accessCode },
          });
        } else {
          this.router.navigate(['/unauthorized']);
        }
      },
    });
  }

  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;
    const isDarkMode = this.isDarkMode ? 'true' : 'false';
    localStorage.setItem('isDarkMode', isDarkMode);
    document.documentElement.classList.toggle('true', this.isDarkMode);
  }
}
