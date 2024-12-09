import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-theme-screen',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './theme-screen.component.html',
  styleUrl: './theme-screen.component.scss',
})
export class ThemeScreenComponent implements OnInit {
  isDarkMode = false;

  ngOnInit(): void {
    // Ambil preferensi tema dari localStorage
    const savedTheme = localStorage.getItem('theme');
    this.isDarkMode = savedTheme === 'dark';
  }

  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;
    const theme = this.isDarkMode ? 'dark' : 'light';
    localStorage.setItem('theme', theme);
    document.documentElement.classList.toggle('dark', this.isDarkMode);
  }
}
