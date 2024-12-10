import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [],
  templateUrl: './navbar.component.html',
  styleUrl: './navbar.component.scss'
})
export class NavbarComponent {
  @Input() username: string = ''; // Nama pengguna diambil dari input
  isSidenavOpen: boolean = false; // Status untuk sidenav

  toggleSidenav() {
    this.isSidenavOpen = !this.isSidenavOpen;
  }
}
