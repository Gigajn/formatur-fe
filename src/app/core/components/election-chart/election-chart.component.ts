import { Component, OnInit, Input, ViewChild, ElementRef, AfterViewInit, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, registerables } from 'chart.js';

Chart.register(...registerables);

@Component({
  selector: 'app-election-chart',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './election-chart.component.html',
  styleUrls: ['./election-chart.component.scss']
})
export class ElectionChartComponent implements OnInit, AfterViewInit, OnChanges {
  @ViewChild('electionChart') electionChart!: ElementRef<HTMLCanvasElement>;
  @Input() candidates: any[] = [];
  @Input() chartType: string = 'bar';

  private chart: Chart | null = null;

  ngOnInit() {

  }

  ngOnChanges(changes: SimpleChanges) {
    if (changes['chartType']) {
      // Jika chartType berubah, kita perlu merender ulang chart dengan tipe baru
      this.updateChartType();
    }

    if (changes['candidates']) {
      // Jika data candidates berubah, kita update chart
      this.updateChart();
    }
  }

  ngAfterViewInit() {
    this.createChart();  // Memastikan chart hanya dibuat setelah elemen canvas tersedia
  }

  ngOnDestroy() { this.chart?.destroy(); }
  private createChart() {
    const ctx = this.electionChart.nativeElement.getContext('2d');
    if (!ctx) return;

    const labels = this.candidates.map(candidate => candidate.name);
    const data = this.candidates.map(candidate => candidate.voteCount);  // Pastikan data yang dipakai sesuai dengan struktur input


    this.chart = new Chart(ctx, {
      type: this.chartType.toLowerCase() as any,
      data: {
        labels: labels,
        datasets: [{
          label: 'Jumlah Pemilih',
          data: data,
          backgroundColor: [
            'rgba(162, 18, 40, 0.6)',
            'rgba(227, 145, 27, 0.6)',
            'rgba(91, 38, 65, 0.6)'
          ],
          borderColor: [
            'rgba(162, 18, 40, 1)',
            'rgba(227, 145, 27, 1)',
            'rgba(91, 38, 65, 1)'
          ],
          borderWidth: 1
        }]
      },
      options: {
        responsive: true,
        animation: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? false : {duration:450},
        maintainAspectRatio: false,
        scales: {
          y: {
            beginAtZero: true,
            title: {
              display: true,
              text: 'Jumlah Pemilih'
            }
          }
        },
        plugins: {
          title: {
            display: true,
            text: 'Grafik Hasil Pemilu'
          }
        }
      }
    });
  }

  private updateChart() {
    if (this.chart) {
      const labels = this.candidates.map(candidate => candidate.name);
      const data = this.candidates.map(candidate => candidate.voteCount);  // Pastikan konsistensi data

      this.chart.data.labels = labels;
      this.chart.data.datasets[0].data = data;
      this.chart.update();
    }
  }

  private updateChartType() {
    if (this.chart) {
      this.chart.destroy(); // Hancurkan chart yang lama
      this.createChart();   // Buat ulang chart dengan tipe baru
    }
  }
}
