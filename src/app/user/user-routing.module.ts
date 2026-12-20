import { VotePageComponent } from './components/vote-page/vote-page.component';
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { userAuthGuard } from '../core/guards/user-auth.guard';

const routes: Routes = [
  {
    path: '',
    children: [
      {
        path: '',
        component: VotePageComponent,
        canActivate: [userAuthGuard],
        pathMatch: 'full',
      },
      {
        path: ':id',
        component: VotePageComponent,
        canActivate: [userAuthGuard],
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class UserRoutingModule {}
