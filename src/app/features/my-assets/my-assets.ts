import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MyAssetsService } from './my-assets.service';
import { Modal } from '../../shared/modal/modal';
import { maintenanceTypeLabel } from '../../shared/labels';
import {
  MantenimientoRequest,
  MiAsignacionResponse,
  TipoMantenimiento,
} from './my-assets.model';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../shared/page-size/page-size';

@Component({
  selector: 'app-my-assets',
  standalone: true,
  imports: [CommonModule, FormsModule, Modal, PageSize],
  templateUrl: './my-assets.html',
  styleUrl: './my-assets.css',
})
export class MyAssets implements OnInit {
  private readonly myAssetsService = inject(MyAssetsService);

  readonly asignaciones = signal<MiAsignacionResponse[]>([]);
  readonly cargando = signal(false);
  readonly enviando = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);

  readonly asignacionesActivas = computed(() =>
    this.asignaciones().filter((a: any) => {
      const estado = (a.estadoAsignacion ?? a.estado ?? '').toUpperCase();
      return estado === 'ACTIVA' || estado === '';
    }),
  );

  // Estado del modal de reporte
  activoSeleccionado: MiAsignacionResponse | null = null;
  tipoReporte: TipoMantenimiento = 'FALLA_REPORTADA';
  descripcion = '';

  ngOnInit(): void {
    this.cargarDatos();
  }

  cargarDatos(): void {
    this.cargando.set(true);
    this.errorMsg.set(null);

    this.myAssetsService.getMisAsignaciones().subscribe({
      next: (data) => {
        this.asignaciones.set(data);
        this.currentPage.set(1);
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.message || 'No se pudieron cargar tus activos asignados.');
        this.cargando.set(false);
      },
    });

  }

  totalPages(): number {
    return Math.max(1, Math.ceil(this.asignacionesActivas().length / this.pageSize()));
  }

  changePage(page: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages()));
  }

  firstVisibleAssignment(): number {
    return this.asignacionesActivas().length === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleAssignment(): number {
    return Math.min(this.currentPage() * this.pageSize(), this.asignacionesActivas().length);
  }

  abrirModal(item: MiAsignacionResponse): void {
    this.activoSeleccionado = item;
    this.tipoReporte = 'FALLA_REPORTADA';
    this.descripcion = '';
    this.successMsg.set(null);
    this.errorMsg.set(null);
  }

  readonly modalError = signal<string | null>(null);

  cerrarModal(): void {
    if (this.enviando()) return;
    this.activoSeleccionado = null;
    this.modalError.set(null);
  }

  enviarReporte(): void {
    const idActivo = this.activoSeleccionado?.activo?.id ?? this.activoSeleccionado?.activoId;
    if (!idActivo || !this.descripcion.trim()) return;

    this.enviando.set(true);
    this.errorMsg.set(null);
    this.modalError.set(null);

    const payload: MantenimientoRequest = {
      activoId: idActivo,
      tipo: this.tipoReporte,
      descripcion: this.descripcion.trim(),
    };

    this.myAssetsService.reportarMantenimiento(payload).subscribe({
      next: (res) => {
        this.enviando.set(false);
        this.successMsg.set(res.message || 'Reporte enviado correctamente.');
        this.cerrarModal();
        this.cargarDatos();
      },
      error: (err) => {
        this.enviando.set(false);
        this.modalError.set(err?.message || 'No se pudo enviar el reporte.');
      },
    });
  }

  etiquetaTipo(tipo: TipoMantenimiento): string {
    return maintenanceTypeLabel(tipo);
  }
}
