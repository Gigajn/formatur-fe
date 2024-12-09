import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AdminDashboardService } from './../../../core/services/admin.service';
import { AuthService } from './../../../core/services/auth.service';
import { subscribe } from 'diagnostics_channel';
import { response } from 'express';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './admin-dashboard.component.html',
  styleUrls: ['./admin-dashboard.component.scss'],
})
export class AdminDashboardComponent implements OnInit {
  name: string = '';
  authToken: any;
  userRole: string = '';
  elections: any[] = [];
  isDarkMode: boolean = false;
  isLoading: boolean = true;
  errorMessage: string = '';

  constructor(
    private AdminDashboardService: AdminDashboardService,
    private router: Router,
    private AuthService: AuthService,
  ) {}

  ngOnInit(): void {
    // Memuat data pengguna dan daftar acara
    this.loadUserData();
    this.loadThemePreference();
    this.authToken = this.AuthService.getAuthToken();
  }

  loadUserData(): void {
    this.isLoading = true;

    this.AuthService.getRoleFromBackend().subscribe({
      next: (response) => {
        this.userRole = response.data.role; // Update the role from API response
        this.fetchElections(); // Fetch elections based on the role
      },
      error: (error) => {
        console.error('Error fetching user role:', error);
        this.errorMessage = 'Failed to determine user role.';
        this.isLoading = false;
      },
    });
  }


  fetchElections(): void {
    this.AdminDashboardService.getElections().subscribe({
      next: (response: any) => {
        this.elections = response.data.elections; // Populate the elections array
        this.name = response.data.elections[0].creator.name;
        console.log(this.elections);

        this.isLoading = false; // Stop loading after data is fetched
      },
      error: (error) => {
        console.error('Error fetching elections:', error);
        this.errorMessage = 'Failed to load events.';
        this.isLoading = false; // Stop loading in case of error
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

  navigateToEventInput(): void {
    this.router.navigate(['/admin/manage']);
  }
  navigateToDetail(id: number) {
    // console.log(this.router.navigate(['/admin/manage', id]));
    this.router.navigate(['/admin/manage', id])
    // this.router.navigate(['/election', id]);
  }
    // Handle delete election
    deleteElection(id: string) {
      if (confirm('Are you sure you want to delete this election?')) {

        this.AdminDashboardService.deleteElection(id, this.authToken).subscribe(
          () => {
            console.log('Election deleted successfully');
            this.fetchElections();  // Refresh the election list
          },
          (error) => {
            console.error('Error deleting election:', error);
            alert('Failed to delete election');
          }
        );
      }
    }
}
