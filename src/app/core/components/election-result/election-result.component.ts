import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ElectionService } from '../../services/election.service';
import { ActivatedRoute, Router } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { animate, style, transition, trigger } from '@angular/animations';
import { ElectionChartComponent } from '../election-chart/election-chart.component';

@Component({
  selector: 'app-election-result',
  standalone: true,
  imports: [CommonModule, ElectionChartComponent],
  animations: [
    trigger('fadeIn', [
      transition(':enter', [
        style({ opacity: 0, transform: 'translateY(20px)' }),
        animate('300ms ease-out', style({ opacity: 1, transform: 'translateY(0)' }))
      ])
    ])
  ],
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
  candidates: any[] = [];
  errorMessage: string = ''; // Error handling
  isModalOpen: boolean = false;

  constructor(
    private electionService: ElectionService,
    private route: ActivatedRoute,
    private AuthService: AuthService,
    private router: Router,

  ) {}
  ngOnInit(): void {
    this.loadThemePreference();
    this.getAccessCode();
  }

  getAccessCode(): void {
    this.route.queryParams.subscribe((params) => {
      const accessCode = this.AuthService.getAccessCode();
      const authToken = this.AuthService.getAuthToken();


      if (accessCode) {
        this.fetchElectionData(accessCode, authToken);
      } else {
        this.errorMessage = 'Access code is missing!';
        this.router.navigate(['/unauthorized']);
      }
    });
  }

  fetchElectionData(accessCode: string, authToken: string): void {
    this.electionService.getElectionData(accessCode, authToken).subscribe({
      next: (response) => {
        if (response.status === 'ONGOING') {
          this.candidates = response.data.candidates;
          this.electionData = response.data;
          this.isLoading = false;
          
        } else if (response.status === 'PENDING') {
          this.isLoading = true;
        } else if (response.status === 'COMPLETED') {
          this.router.navigate(['/results'], {
            queryParams: { electionId: response.data.electionId },
          });
        } else {
          this.errorMessage = 'Invalid election status.';
        }
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Failed to fetch election data.';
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

    // Fungsi untuk membuka modal
    openGraphModal() {
      this.isModalOpen = true;
    }

    // Fungsi untuk menutup modal
    closeGraphModal() {
      this.isModalOpen = false;
    }

  goBack() {
    throw new Error('Method not implemented.');
  }
}
