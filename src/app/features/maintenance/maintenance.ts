import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MaintenanceService } from './maintenance.service';
import {
  EstadoMantenimiento,
  MantenimientoAdminResponse,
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

  readonly reportes = signal<MantenimientoAdminResponse[]>([]);
  readonly filtroEstado = signal<'TODOS' | EstadoMantenimiento>('TODOS');
  readonly cargando = signal(false);
  readonly actualizandoId = signal<number | null>(null);
  readonly successMsg = signal<string | null>(null);
  readonly errorMsg = signal<string | null>(null);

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
        this.cargando.set(false);
      },
      error: (err) => {
        this.errorMsg.set(err?.error?.message || 'Error loading maintenance reports.');
        this.cargando.set(false);
      },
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
