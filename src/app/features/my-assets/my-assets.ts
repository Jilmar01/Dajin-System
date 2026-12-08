import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MyAssetsService } from './my-assets.service';
import {
  MantenimientoRequest,
  MantenimientoResponse,
  MiAsignacionResponse,
  TipoMantenimiento,
} from './my-assets.model';

@Component({
  selector: 'app-my-assets',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './my-assets.html',
  styleUrl: './my-assets.css',
})
export class MyAssets implements OnInit {
  private readonly myAssetsService = inject(MyAssetsService);

  readonly asignaciones = signal<MiAsignacionResponse[]>([]);
  readonly reportes = signal<MantenimientoResponse[]>([]);
  readonly cargando = signal(false);
  readonly enviando = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly successMsg = signal<string | null>(null);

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
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Error al cargar tus activos asignados.');
        this.cargando.set(false);
      },
    });

    this.myAssetsService.getMisReportes().subscribe({
      next: (data) => this.reportes.set(data),
      error: () => {},
    });
  }

  abrirModal(item: MiAsignacionResponse): void {
    this.activoSeleccionado = item;
    this.tipoReporte = 'FALLA_REPORTADA';
    this.descripcion = '';
    this.successMsg.set(null);
    this.errorMsg.set(null);
  }

  cerrarModal(): void {
    this.activoSeleccionado = null;
  }

  enviarReporte(): void {
    const idActivo = this.activoSeleccionado?.activo?.id ?? this.activoSeleccionado?.activoId;
    if (!idActivo || !this.descripcion.trim()) return;

    this.enviando.set(true);
    this.errorMsg.set(null);

    const payload: MantenimientoRequest = {
      activoId: idActivo,
      tipo: this.tipoReporte,
      descripcion: this.descripcion.trim(),
    };

    this.myAssetsService.reportarMantenimiento(payload).subscribe({
      next: (res) => {
        this.enviando.set(false);
        this.successMsg.set(res.message || 'Novedad reportada correctamente.');
        this.cerrarModal();
        this.cargarDatos();
      },
      error: (err) => {
        this.enviando.set(false);
        this.errorMsg.set(err?.error?.message || 'No se pudo registrar el reporte.');
      },
    });
  }

  etiquetaTipo(tipo: TipoMantenimiento): string {
    switch (tipo) {
      case 'FALLA_REPORTADA':
        return 'Daño / Falla';
      case 'PREVENTIVO':
        return 'Preventivo';
      case 'CORRECTIVO':
        return 'Correctivo';
    }
  }
}
