import { AuthService } from './../services/auth.service';
import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';


export const AuthGuard: CanActivateFn = async (route, state) => {
  const authService = inject(AuthService); // Inject AuthService
  const router = inject(Router); // Inject Router

  try {
    // Use firstValueFrom to convert observable to promise and await its result
    const roleResponse = await firstValueFrom(authService.getRoleFromBackend());
    const role = roleResponse.data.role;

    if (role === 'ADMIN' || role === 'SUPERADMIN') {
      return true; // Allow access if role is 'USER'
    } else {
      // Redirect to login if the role is not 'USER'
      router.navigate(['/login']);
      return false;
    }
  } catch (error) {
    // Handle error (if any) and redirect to login page
    console.error('Error fetching role', error);

    router.navigate(['/login']);
    return false;
  }
}
