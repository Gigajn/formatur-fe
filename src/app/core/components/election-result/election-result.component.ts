import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ElectionService } from '../../services/election.service';

@Component({
  selector: 'app-election-result',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './election-result.component.html',
  styleUrl: './election-result.component.scss',
})
export class ElectionResultComponent implements OnInit {
  isDarkMode: boolean = false;
  selectedGraphType: string = 'Bar';
  graphTypes: string[] = ['Bar', 'Line', 'Pie', 'Doughnut'];
  isLoading: boolean = true;
  electionId!: string; // ID dari rute
  electionData: any; // Data hasil pemilu
  errorMessage: string = ''; // Error handling

  constructor(private electionService: ElectionService) {}
  ngOnInit(): void {
    this.loadThemePreference();
  }

  fetchElectionData(): void {
    this.isLoading = true; // Tampilkan loading

    this.electionService.getElectionDataById(this.electionId).subscribe({
      next: (data) => {
        this.electionData = data;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Gagal memuat data pemilu.';
        this.isLoading = false;
      },
    });
  }

  onGraphTypeChange(type: string): void {
    this.selectedGraphType = type; // Perbarui jenis grafik yang dipilih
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

  goBack() {
    throw new Error('Method not implemented.');
  }
}
