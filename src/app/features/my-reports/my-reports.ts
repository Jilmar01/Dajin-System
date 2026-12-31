import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { MyAssetsService } from '../my-assets/my-assets.service';
import { MantenimientoResponse } from '../my-assets/my-assets.model';
import { Router } from '@angular/router';
import { maintenanceStatusLabel, maintenanceTypeLabel } from '../../shared/labels';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../shared/page-size/page-size';

@Component({
  selector: 'app-my-reports',
  standalone: true,
  imports: [CommonModule, PageSize],
  templateUrl: './my-reports.html',
  styleUrl: './my-reports.css',
})
export class MyReports implements OnInit {
  private readonly myAssetsService = inject(MyAssetsService);
  private readonly router = inject(Router);

  readonly reports = signal<MantenimientoResponse[]>([]);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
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
        this.error.set(err.message || 'No se pudieron cargar tus reportes.');
        this.loading.set(false);
      },
    });
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.reports().length / this.pageSize()));
  }

  changePage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  firstVisibleReport(): number {
    return this.reports().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleReport(): number {
    return Math.min(this.currentPage() * this.pageSize(), this.reports().length);
  }

  statusLabel(status: MantenimientoResponse['estado']): string {
    return maintenanceStatusLabel(status);
  }

  typeLabel(type: MantenimientoResponse['tipo']): string {
    return maintenanceTypeLabel(type);
  }

  viewReport(id: number): void {
    void this.router.navigate(['/my-reports', id]);
  }
}
