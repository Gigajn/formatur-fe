import { VotePageComponent } from './components/vote-page/vote-page.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { UserDashboardComponent } from './components/user-dashboard/user-dashboard.component';
import { userAuthGuard } from '../core/guards/user-auth.guard';

const routes: Routes = [
  {
    path: '',
    children: [
      { path: '', component: VotePageComponent },
      { path: 'grafik', component: VotePageComponent, canActivate: [userAuthGuard] }, // Tambahkan rute lain jika perlu
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class UserRoutingModule { }
