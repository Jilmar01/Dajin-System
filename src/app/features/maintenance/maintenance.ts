import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaintenanceService } from './maintenance.service';
import { AssetService } from '../asset/asset.service';
import { AssetResponse } from '../asset/asset.model';
import { finalize } from 'rxjs';
import { Router } from '@angular/router';
import {
  EstadoMantenimiento,
  MantenimientoAdminResponse,
  MantenimientoRequest,
  TipoMantenimiento,
} from './maintenance.model';

@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './maintenance.html',
  styleUrl: './maintenance.css',
})
export class Maintenance implements OnInit {
  private readonly maintenanceService = inject(MaintenanceService);
  private readonly assetService = inject(AssetService);
  private readonly router = inject(Router);

  readonly reportes = signal<MantenimientoAdminResponse[]>([]);
  readonly filtroEstado = signal<'TODOS' | EstadoMantenimiento>('TODOS');
  selectedStatus: 'TODOS' | EstadoMantenimiento = 'TODOS';
  readonly cargando = signal(false);
  readonly actualizandoId = signal<number | null>(null);
  readonly successMsg = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly pageSize = 5;
  readonly currentPage = signal(1);
  readonly assets = signal<AssetResponse[]>([]);
  readonly isLoadingAssets = signal(false);
  readonly isCreating = signal(false);
  readonly createModalOpen = signal(false);
  readonly createError = signal<string | null>(null);
  readonly newReport = { activoId: 0, tipo: 'FALLA_REPORTADA' as TipoMantenimiento, descripcion: '' };

  readonly reportesFiltrados = computed(() => {
    const filtro = this.filtroEstado();
    if (filtro === 'TODOS') return this.reportes();
    return this.reportes().filter((r) => r.estado === filtro);
  });

  readonly conteos = computed(() => {
    const lista = this.reportes();
    return {
      total: lista.length,
      abiertos: lista.filter((r) => r.estado === 'ABIERTO').length,
      enProceso: lista.filter((r) => r.estado === 'EN_PROCESO').length,
      resueltos: lista.filter((r) => r.estado === 'RESUELTO').length,
    };
  });

  ngOnInit(): void {
    this.cargarReportes();
  }

  cargarReportes(): void {
    this.cargando.set(true);
    this.errorMsg.set(null);

    this.maintenanceService.listarTodos().subscribe({
      next: (data) => {
        this.reportes.set(data);
        this.currentPage.set(1);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Error loading maintenance reports.');
        this.cargando.set(false);
      },
    });
  }

  applyFilters(): void {
    this.filtroEstado.set(this.selectedStatus);
    this.currentPage.set(1);
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.reportesFiltrados().length / this.pageSize));
  }

  changePage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  firstVisibleReport(): number {
    return this.reportesFiltrados().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1;
  }

  lastVisibleReport(): number {
    return Math.min(this.currentPage() * this.pageSize, this.reportesFiltrados().length);
  }

  openCreateModal(): void {
    this.errorMsg.set(null);
    this.successMsg.set(null);
    this.createError.set(null);
    this.newReport.activoId = 0;
    this.newReport.tipo = 'FALLA_REPORTADA';
    this.newReport.descripcion = '';
    this.createModalOpen.set(true);
    if (this.assets().length > 0) return;

    this.isLoadingAssets.set(true);
    this.assetService.getAssets().pipe(finalize(() => this.isLoadingAssets.set(false))).subscribe({
      next: (assets) => this.assets.set(assets),
      error: (err: Error) => this.createError.set(err.message || 'Could not load assets.'),
    });
  }

  closeCreateModal(): void {
    if (!this.isCreating()) this.createModalOpen.set(false);
  }

  createReport(): void {
    const payload: MantenimientoRequest = {
      activoId: Number(this.newReport.activoId),
      tipo: this.newReport.tipo,
      descripcion: this.newReport.descripcion.trim(),
    };
    if (!payload.activoId || !payload.descripcion || this.isCreating()) return;

    this.isCreating.set(true);
    this.errorMsg.set(null);
    this.createError.set(null);
    this.successMsg.set(null);
    this.maintenanceService.crear(payload).pipe(finalize(() => this.isCreating.set(false))).subscribe({
      next: (response) => {
        this.createModalOpen.set(false);
        this.successMsg.set(response.message || 'Maintenance report created successfully.');
        this.cargarReportes();
      },
      error: (err: Error) => this.createError.set(err.message || 'Could not create maintenance report.'),
    });
  }

  cambiarEstado(item: MantenimientoAdminResponse, nuevoEstado: EstadoMantenimiento): void {
    if (item.estado === nuevoEstado) return;

    this.actualizandoId.set(item.id);
    this.successMsg.set(null);
    this.errorMsg.set(null);

    this.maintenanceService.actualizarEstado(item.id, nuevoEstado).subscribe({
      next: (res) => {
        this.actualizandoId.set(null);
        this.successMsg.set(res.message || `Status updated to ${nuevoEstado}.`);
        this.cargarReportes();
      },
      error: (err) => {
        this.actualizandoId.set(null);
        this.errorMsg.set(err?.error?.message || 'Could not update maintenance status.');
      },
    });
  }

  viewMaintenance(item: MantenimientoAdminResponse): void {
    void this.router.navigate(['/maintenances', item.id]);
  }

  nombreEmpleado(emp?: MantenimientoAdminResponse['empleado']): string {
    if (!emp) return 'N/A';
    if (emp.nombreCompleto) return emp.nombreCompleto;
    const combinado = `${emp.nombres ?? ''} ${emp.apellidos ?? ''}`.trim();
    return combinado || `#${emp.id}`;
  }

  etiquetaTipo(tipo: TipoMantenimiento): string {
    switch (tipo) {
      case 'FALLA_REPORTADA':
        return 'Damage / Failure';
      case 'PREVENTIVO':
        return 'Preventive';
      case 'CORRECTIVO':
        return 'Corrective';
    }
  }
}
