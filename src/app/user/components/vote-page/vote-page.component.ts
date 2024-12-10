import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { VoteService } from '../../../core/services/vote.service';
import { ElectionService } from './../../../core/services/election.service';
import { AuthService } from './../../../core/services/auth.service';
import { ActivatedRoute, Router } from '@angular/router';
import { DomSanitizer, SafeUrl } from '@angular/platform-browser';

@Component({
  selector: 'app-vote-page',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './vote-page.component.html',
  styleUrls: ['./vote-page.component.scss'],
})
export class VotePageComponent implements OnInit {
  isDarkMode: boolean = false; // Status tema (gelap atau terang)
  errorMessage: string = '';
  idElection!: string;
  candidates: any[] = [];
  isLoading: boolean = true;
  showDetailModal = false;
  selectedDetail: any;
  selectedCandidate: any;
  selectedCandidates: string[] = []; // Array of selected candidates' IDs
  SelectionCount!: number; // Minimal candidates to select
  authToken!: string;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private voteService: VoteService,
    private electionService: ElectionService,
    private AuthService: AuthService,
    private sanitizer: DomSanitizer
  ) {}

  ngOnInit(): void {
    this.loadThemePreference();
    this.getAccessCode();
    this.authToken = this.AuthService.getAuthToken();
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
        console.log(response);

        if (response.status === 'ONGOING') {
          this.candidates = response.data.candidates;
          this.idElection = response.data._id;
          this.SelectionCount = response.data.requiredVotes;
          this.isLoading = false;

        } else if (response.status === 'PENDING') {
          this.isLoading = true;
        } else if (response.status === 'COMPLETED') {
          alert(
            'Election have be done. You will be redirected to the election result page.'
          );
          this.idElection = response.data._id;
          console.log(this.idElection);



          this.router.navigate(['election-result/', this.idElection]);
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

  selectCandidate(candidateId: string): void {
    this.selectedCandidate = candidateId;
  }

  showDetails(candidate: any, event: Event): void {
    event.stopPropagation();
    this.selectedDetail = candidate;
    this.showDetailModal = true;
  }

  closeModal(): void {
    this.showDetailModal = false;
    this.selectedDetail = null;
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

  toggleSelection(candidateId: string): void {
    const index = this.selectedCandidates.indexOf(candidateId);
    if (index > -1) {
      // If candidate is already selected, remove it
      this.selectedCandidates.splice(index, 1);
    } else {
      // If candidate is not selected, add it
      this.selectedCandidates.push(candidateId);

    }
  }

  submitVote(): void {
    // Menampilkan kandidat yang dipilih untuk debugging


    // Memeriksa apakah ada kandidat yang dipilih dan jumlah kandidat sesuai dengan yang diharapkan
    if (
      this.selectedCandidates &&
      this.selectedCandidates.length == this.SelectionCount
    ) {
      // Mengubah data menjadi format yang sesuai: { "candidateIds": ["id_kandidat1", "id_kandidat2", ...] }
      const candidateIds = {
        candidateIds: this.selectedCandidates, // Ini adalah array kandidat yang dipilih
      };



      // Ganti dengan logika pemungutan suara yang sesuai
      this.voteService
        .submitVote(this.selectedCandidates, this.idElection, this.authToken)
        .subscribe({
          next: () => {
            this.router.navigate(['election-result/', this.idElection]);
          },
          error: (error) => {
            if (error.error.message == 'User has already voted') {
              // Show alert before navigating
              alert(
                'You have already voted. You will be redirected to the election result page.'
              );
              this.router.navigate(['election-result/', this.idElection]);
            }
            this.errorMessage =
              'Failed to submit your vote. Please try again later.';
            console.error('Error submitting vote:', error);
          },
        });
    } else {
      // Jika tidak ada kandidat yang dipilih atau jumlah kandidat tidak sesuai
      this.errorMessage =
        'Please select at least the required number of candidates before submitting your vote.';
    }
  }
}
