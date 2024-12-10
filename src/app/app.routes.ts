import { Routes } from '@angular/router';
import { LoginComponent } from './core/components/login/login.component';
import { ElectionResultComponent } from './core/components/election-result/election-result.component';

export const routes: Routes = [
  { path: 'login', component: LoginComponent },
  {
    path: 'election-result/:id', component: ElectionResultComponent
  },
  {
    path: 'admin',
    loadChildren: () =>
      import('./admin/admin-routing.module').then((m) => m.AdminRoutingModule),
  },
  {
    path: 'user',
    loadChildren: () =>
      import('./user/user-routing.module').then((m) => m.UserRoutingModule),
  },
  { path: '', redirectTo: '/login', pathMatch: 'full' },
  { path: '**', redirectTo: '/login' }, // Redirect untuk rute tidak valid
];
