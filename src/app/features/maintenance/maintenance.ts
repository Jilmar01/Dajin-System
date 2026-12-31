import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { finalize, forkJoin, switchMap } from 'rxjs';
import { AssetResponse } from '../asset/asset.model';
import { AssetService } from '../asset/asset.service';
import { AssetStatus } from '../asset/asset.status';
import { AssignmentService } from '../assignment/assignment.service';
import { AssignmentStatus } from '../assignment/assignment.status';
import { MaintenanceService } from './maintenance.service';
import { EstadoMantenimiento, MantenimientoAdminResponse, TipoMantenimiento } from './maintenance.model';
import { ConfirmService } from '../../shared/confirm-dialog/confirm.service';
import { maintenanceStatusLabel, maintenanceTypeLabel } from '../../shared/labels';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../shared/page-size/page-size';

@Component({
  selector: 'app-maintenance',
  standalone: true,
  imports: [CommonModule, FormsModule, PageSize],
  templateUrl: './maintenance.html',
  styleUrl: './maintenance.css',
})
export class Maintenance implements OnInit {
  private readonly maintenanceService = inject(MaintenanceService);
  private readonly assetService = inject(AssetService);
  private readonly assignmentService = inject(AssignmentService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);

  readonly reportes = signal<MantenimientoAdminResponse[]>([]);
  private readonly activosEnMantenimiento = signal<AssetResponse[]>([]);
  readonly filtroEstado = signal<'TODOS' | EstadoMantenimiento>('TODOS');
  selectedStatus: 'TODOS' | EstadoMantenimiento = 'TODOS';
  readonly cargando = signal(false);
  readonly actualizandoId = signal<number | null>(null);
  readonly successMsg = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);

  readonly reportesFiltrados = computed(() => {
    const filtro = this.filtroEstado();
    if (filtro === 'TODOS') return this.reportes();
    return this.reportes().filter((r) => r.estado === filtro);
  });

  /** Equipos puestos en mantenimiento desde "Activos", sin un reporte pendiente de un empleado. */
  readonly activosSinReporte = computed(() => {
    const conReporte = new Set(
      this.reportes().filter((r) => r.estado !== 'RESUELTO').map((r) => r.activo?.id),
    );
    return this.activosEnMantenimiento().filter((activo) => !conReporte.has(activo.id));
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

    forkJoin({
      reportes: this.maintenanceService.listarTodos(),
      activos: this.assetService.filterAssets({ estado: AssetStatus.IN_MAINTENANCE }),
    }).subscribe({
      next: ({ reportes, activos }) => {
        this.reportes.set(reportes);
        this.activosEnMantenimiento.set(activos);
        this.changePage(this.currentPage());
        this.cargando.set(false);
      },
      error: (err: Error) => {
        this.errorMsg.set(err?.message || 'No se pudieron cargar los reportes de mantenimiento.');
        this.cargando.set(false);
      },
    });
  }

  applyFilters(): void {
    this.filtroEstado.set(this.selectedStatus);
    this.currentPage.set(1);
  }

  filtrarPor(estado: 'TODOS' | EstadoMantenimiento): void {
    this.selectedStatus = estado;
    this.applyFilters();
  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.reportesFiltrados().length / this.pageSize()));
  }

  changePage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  firstVisibleReport(): number {
    return this.reportesFiltrados().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleReport(): number {
    return Math.min(this.currentPage() * this.pageSize(), this.reportesFiltrados().length);
  }

  async cambiarEstado(item: MantenimientoAdminResponse, nuevoEstado: EstadoMantenimiento): Promise<void> {
    if (item.estado === nuevoEstado || this.actualizandoId() !== null) return;

    const resolver = nuevoEstado === 'RESUELTO';
    const confirmed = await this.confirm.ask({
      title: resolver ? 'Marcar como resuelto' : 'Iniciar reparación',
      message: resolver
        ? `¿Confirmas que el mantenimiento del activo "${item.activo?.nombre}" está resuelto? Esta acción no se puede revertir.`
        : `¿Deseas iniciar la reparación del activo "${item.activo?.nombre}"?`,
      confirmText: resolver ? 'Marcar resuelto' : 'Iniciar reparación',
      tone: 'primary',
    });
    if (!confirmed) return;

    this.actualizandoId.set(item.id);
    this.successMsg.set(null);
    this.errorMsg.set(null);

    this.maintenanceService.actualizarEstado(item.id, nuevoEstado).subscribe({
      next: (res) => {
        this.actualizandoId.set(null);
        this.successMsg.set(res.message || `Estado actualizado a ${this.etiquetaEstado(nuevoEstado)}.`);
        this.cargarReportes();
      },
      error: (err: Error) => {
        this.actualizandoId.set(null);
        this.errorMsg.set(err?.message || 'No se pudo actualizar el estado del mantenimiento.');
      },
    });
  }

  async finalizarMantenimiento(activo: AssetResponse): Promise<void> {
    if (this.actualizandoId() !== null) return;

    const confirmed = await this.confirm.ask({
      title: 'Finalizar mantenimiento',
      message: `¿Confirmas que "${activo.nombre}" ya está listo para usarse?`,
      confirmText: 'Finalizar',
      tone: 'primary',
    });
    if (!confirmed) return;

    this.actualizandoId.set(activo.id);
    this.successMsg.set(null);
    this.errorMsg.set(null);

    // Si alguien lo tiene asignado vuelve a ASIGNADO; si no, queda DISPONIBLE.
    this.assignmentService.getAssignmentsByAsset(activo.id).pipe(
      switchMap((asignaciones) => this.assetService.updateStatusAssets(
        activo.id,
        asignaciones.some((a) => a.estadoAsignacion === AssignmentStatus.ACTIVE)
          ? AssetStatus.ASSIGNED
          : AssetStatus.AVAILABLE,
      )),
      finalize(() => this.actualizandoId.set(null)),
    ).subscribe({
      next: () => {
        this.successMsg.set(`"${activo.nombre}" salió de mantenimiento.`);
        this.cargarReportes();
      },
      error: (err: Error) =>
        this.errorMsg.set(err?.message || 'No se pudo finalizar el mantenimiento.'),
    });
  }

  viewAsset(activo: AssetResponse): void {
    void this.router.navigate(['/assets', activo.id]);
  }

  viewMaintenance(item: MantenimientoAdminResponse): void {
    void this.router.navigate(['/maintenances', item.id]);
  }

  nombreEmpleado(emp?: MantenimientoAdminResponse['empleado']): string {
    if (!emp) return 'N/D';
    if (emp.nombreCompleto) return emp.nombreCompleto;
    const combinado = `${emp.nombres ?? ''} ${emp.apellidos ?? ''}`.trim();
    return combinado || `#${emp.id}`;
  }

  etiquetaTipo(tipo: TipoMantenimiento): string {
    return maintenanceTypeLabel(tipo);
  }

  etiquetaEstado(estado: EstadoMantenimiento): string {
    return maintenanceStatusLabel(estado);
  }
}
