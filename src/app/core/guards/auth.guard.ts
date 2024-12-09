import { AuthService } from './../services/auth.service';
import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map, catchError } from 'rxjs/operators';

@Injectable({
  providedIn: 'root',
})
export class AuthGuard implements CanActivate {
  constructor(
    private authService: AuthService,
    private router: Router,
    private http: HttpClient
  ) {}

  canActivate(): Observable<boolean> {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return new Observable<boolean>((observer) => observer.next(false));
    }

    // Fetch role securely from the backend
    return this.http.get<{ success: boolean; data: { role: string } }>('/api/v1/auth/user-role').pipe(
      map((response) => {
        const role = response.data.role;
        console.log(role);

        // Store role for frontend usage (temporary in-memory storage)
        this.authService.setUserRole(role);

        // Allow access based on role
        if (role === 'ADMIN' || role === 'SUPERADMIN') {
          return true;
        } else {
          this.router.navigate(['/unauthorized']); // Redirect unauthorized users
          return false;
        }
      }),
      catchError((error) => {
        console.error('Error fetching user role:', error);
        this.router.navigate(['/login']); // Redirect to login on error
        return new Observable<boolean>((observer) => observer.next(false));
      })
    );
  }
}
