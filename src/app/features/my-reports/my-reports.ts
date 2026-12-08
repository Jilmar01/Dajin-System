import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MyAssetsService } from '../my-assets/my-assets.service';
import { MantenimientoResponse } from '../my-assets/my-assets.model';
import { Router } from '@angular/router';

@Component({
  selector: 'app-my-reports',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './my-reports.html',
  styleUrl: './my-reports.css',
})
export class MyReports implements OnInit {
  private readonly myAssetsService = inject(MyAssetsService);
  private readonly router = inject(Router);

  readonly reports = signal<MantenimientoResponse[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly pageSize = 5;
  readonly currentPage = signal(1);

  ngOnInit(): void {
    this.loading.set(true);
    this.myAssetsService.getMisReportes().subscribe({
      next: (reports) => {
        this.reports.set(reports);
        this.currentPage.set(1);
        this.loading.set(false);
      },
      error: (err: Error) => {
        this.error.set(err.message || 'Could not load your reports.');
        this.loading.set(false);
      },
    });
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.reports().length / this.pageSize));
  }

  changePage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  firstVisibleReport(): number {
    return this.reports().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1;
  }

  lastVisibleReport(): number {
    return Math.min(this.currentPage() * this.pageSize, this.reports().length);
  }

  statusLabel(status: MantenimientoResponse['estado']): string {
    switch (status) {
      case 'ABIERTO': return 'Open';
      case 'EN_PROCESO': return 'In Progress';
      case 'RESUELTO': return 'Resolved';
    }
  }

  typeLabel(type: MantenimientoResponse['tipo']): string {
    switch (type) {
      case 'FALLA_REPORTADA': return 'Damage / Failure';
      case 'PREVENTIVO': return 'Preventive';
      case 'CORRECTIVO': return 'Corrective';
    }
  }

  viewReport(id: number): void {
    void this.router.navigate(['/my-reports', id]);
  }
}
