import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { VoteService } from '../../../core/services/vote.service';
import { ElectionService } from './../../../core/services/election.service';
import { AuthService } from './../../../core/services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';

@Component({
  selector: 'app-vote-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './vote-page.component.html',
  styleUrls: ['./vote-page.component.scss']
})
export class VotePageComponent implements OnInit {
  isDarkMode: boolean = false; // Status tema (gelap atau terang)
  errorMessage: string = '';
  electionData: any[] = [];
  isLoading: boolean = true;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private voteService: VoteService,
    private electionService: ElectionService,
    private AuthService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadThemePreference();
    this.getAccessCode();
  }

  getAccessCode(): void{
    this.route.queryParams.subscribe((params) => {
      const accessCode = this.AuthService.getAccessCode();
      const authToken = this.AuthService.getAuthToken();
      console.log(accessCode);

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
          this.electionData = response.data;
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
        this.errorMessage =
          error.error?.message || 'Failed to fetch election data.';
      },
    });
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
