import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AdminDashboardComponent } from './components/admin-dashboard/admin-dashboard.component';
import { AuthGuard } from '../core/guards/auth.guard';
import { ManageElectionsComponent } from './components/manage-elections/manage-elections.component';

const routes: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        component: AdminDashboardComponent,
        canActivate: [AuthGuard],
      }, // Default admin dashboard
      {
        path: 'manage',
        component: ManageElectionsComponent,
        canDeactivate: [(c: ManageElectionsComponent) => c.canLeave()],
        canActivate: [AuthGuard],
      },
      {
        path: 'manage/:id',
        component: ManageElectionsComponent,
        canDeactivate: [(c: ManageElectionsComponent) => c.canLeave()],
        canActivate: [AuthGuard],
      },
      {
        path: 'report/:id',
        canActivate: [AuthGuard],
        loadComponent: () => import('./report').then((m) => m.Report),
      },
      // { path: 'manage', component: AdminDashboardComponent, canActivate: [AuthGuard] }, // Tambahkan rute lain jika perlu
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class AdminRoutingModule {}
