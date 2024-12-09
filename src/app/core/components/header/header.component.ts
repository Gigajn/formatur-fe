import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './header.component.html',
  styleUrl: './header.component.scss'
})
export class HeaderComponent implements OnInit {
  isDarkMode: boolean = false;

  ngOnInit(): void {
    this.loadThemePreference();
  }

  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;
    localStorage.setItem('isDarkMode', JSON.stringify(this.isDarkMode));
    document.documentElement.classList.toggle('dark', this.isDarkMode);
  }

  loadThemePreference(): void {
    const darkMode = localStorage.getItem('isDarkMode');
    this.isDarkMode = darkMode ? JSON.parse(darkMode) : false;
  }
}
