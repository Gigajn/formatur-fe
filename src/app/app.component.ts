import { isPlatformBrowser } from '@angular/common';
import { Component, Inject, PLATFORM_ID, OnInit } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet],
  templateUrl: './app.component.html',
  styleUrl: './app.component.scss'
})
export class AppComponent implements OnInit {
  title = 'formatur-fe';
  isDarkMode = false;

  constructor(@Inject(PLATFORM_ID) private platformId: any) {}

  ngOnInit(): void {
    if (isPlatformBrowser(this.platformId)) {
      // Hanya lakukan ini di browser (klien)
      const darkMode = localStorage.getItem('isDarkMode');
      if (darkMode) {
        this.isDarkMode = JSON.parse(darkMode);
      }
    }
  }

  toggleTheme() {
    this.isDarkMode = !this.isDarkMode;
    if (isPlatformBrowser(this.platformId)) {
      // Simpan status mode ke localStorage hanya di browser
      localStorage.setItem('isDarkMode', JSON.stringify(this.isDarkMode));
    }
    document.documentElement.classList.toggle('dark', this.isDarkMode);
  }

}
