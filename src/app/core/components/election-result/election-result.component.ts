import { Component, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { ElectionService } from '../../services/election.service';
import { AuthService } from '../../services/auth.service';
import { ElectionChartComponent } from '../election-chart/election-chart.component';

@Component({
  selector: 'app-election-result',
  standalone: true,
  imports: [ElectionChartComponent],
  templateUrl: './election-result.component.html',
  styleUrl: '../ballot.scss',
})
export class ElectionResultComponent {
  private api = inject(ElectionService);
  private auth = inject(AuthService);
  private router = inject(Router);
  private id = inject(ActivatedRoute).snapshot.paramMap.get('id');
  selectedGraphType = 'Bar';
  graphTypes = ['Bar', 'Line', 'Pie', 'Doughnut'];
  isLoading = false;
  electionData: any;
  candidates: any[] = [];
  errorMessage = '';
  isModalOpen = false;

  ngOnInit() {
    this.getAccessCode();
  }

  async getAccessCode() {
    if (this.isLoading) return;
    const code = this.auth.getAccessCode();
    if (!code) return this.goBack();
    this.isLoading = true;
    this.errorMessage = '';
    try {
      const { data } = await firstValueFrom(
        this.api.getElectionData(code, this.auth.getAuthToken()),
      );
      if (
        data._id !== this.id ||
        data.status === 'PENDING' ||
        (data.status === 'ONGOING' && !data.hasVoted)
      ) {
        await this.router.navigate(['/user']);
        return;
      }
      this.electionData = data;
      this.candidates = data.candidates;
    } catch {
      this.errorMessage = 'Gagal memuat hasil pemilihan.';
    } finally {
      this.isLoading = false;
    }
  }
  onGraphTypeChange(type: string) {
    this.selectedGraphType = type;
  }
  goBack() {
    this.auth.logout();
    this.router.navigate(['/login']);
  }
}
