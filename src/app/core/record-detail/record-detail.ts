import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';
import { AuthService } from '../auth/auth.service';
import { Rol } from '../../models/rol';
import { AssetDepreciation } from '../../features/asset/asset-depreciation/asset-depreciation';
import { AssetService } from '../../features/asset/asset.service';
import { CategoryService } from '../../features/category/category.service';
import { DepartmentService } from '../../features/department/department.service';
import { EmployeeService } from '../../features/employee/employee.service';
import { MaintenanceService } from '../../features/maintenance/maintenance.service';
import { UserService } from '../../features/user/user.service';
import { assetStatusLabel, maintenanceStatusLabel, maintenanceTypeLabel, roleLabel } from '../../shared/labels';

type DetailResource = 'users' | 'employees' | 'categories' | 'departments' | 'assets' | 'maintenances';

interface DetailRow {
  label: string;
  value: string;
  link?: string;
}

@Component({
  selector: 'app-record-detail',
  standalone: true,
  imports: [AssetDepreciation, CommonModule, RouterLink],
  templateUrl: './record-detail.html',
  styleUrl: './record-detail.css',
})
export class RecordDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly auth = inject(AuthService);
  private readonly users = inject(UserService);
  private readonly employees = inject(EmployeeService);
  private readonly categories = inject(CategoryService);
  private readonly departments = inject(DepartmentService);
  private readonly assets = inject(AssetService);
  private readonly maintenances = inject(MaintenanceService);

  readonly title = signal('Detalles del registro');
  readonly rows = signal<DetailRow[]>([]);
  /** Solo tiene valor en el detalle de un activo. */
  readonly assetId = signal<number | null>(null);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const resource = this.route.snapshot.data['detailResource'] as DetailResource | undefined;
    this.title.set(this.route.snapshot.data['detailTitle'] ?? 'Detalles del registro');

    if (!Number.isInteger(id) || id < 1 || !resource) {
      this.error.set('No se pudo identificar el registro solicitado.');
      this.loading.set(false);
      return;
    }

    if (resource === 'assets') this.assetId.set(id);

    this.load(resource, id).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (record) => this.rows.set(this.formatRecord(record, resource)),
      error: (err: Error) => this.error.set(err.message || 'No se pudieron cargar los detalles del registro.'),
    });
  }

  goBack(): void {
    // El empleado no tiene acceso a la lista general de activos.
    if (this.assetId() !== null && this.auth.isRol([Rol.EMPLEADO])) {
      void this.router.navigate(['/my-assets']);
      return;
    }
    void this.router.navigate(['../'], { relativeTo: this.route });
  }

  private load(resource: DetailResource, id: number): Observable<unknown> {
    switch (resource) {
      case 'users': return this.users.getUserById(id);
      case 'employees': return this.employees.getEmployeeById(id);
      case 'categories': return this.categories.getCategoryById(id);
      case 'departments': return this.departments.getDepartmentById(id);
      case 'assets': return this.assets.getAssetById(id);
      case 'maintenances': return this.maintenances.obtenerPorId(id);
      default: throw new Error('Tipo de registro no soportado.');
    }
  }

  private formatRecord(record: unknown, resource: DetailResource): DetailRow[] {
    const rows: DetailRow[] = [];
    const visit = (value: unknown, name: string): void => {
      const relation = this.relation(name);
      if (relation && value && typeof value === 'object' && !Array.isArray(value)) {
        const related = value as Record<string, unknown>;
        const id = Number(related['id']);
        rows.push({
          label: relation.label,
          value: this.relatedName(related) || (Number.isInteger(id) ? `ID: ${id}` : '\u2014'),
          ...(Number.isInteger(id) && id > 0 && this.canOpen(relation.resource) ? { link: `/${relation.resource}/${id}` } : {}),
        });
        return;
      }
      if (value === null || value === undefined || value === '') {
        rows.push({ label: this.label(name), value: '\u2014' });
      } else if (Array.isArray(value)) {
        rows.push({ label: this.label(name), value: value.map((entry) => this.scalar(entry)).join(', ') || '\u2014' });
      } else if (typeof value === 'object') {
        const entries = Object.entries(value as Record<string, unknown>);
        if (entries.length === 0) rows.push({ label: this.label(name), value: '\u2014' });
        for (const [key, nested] of entries) visit(nested, key);
      } else {
        const idRelation = this.idRelation(name);
        const id = Number(value);
        rows.push({
          label: idRelation?.label ?? this.label(name),
          value: this.displayValue(name, value, resource),
          ...(idRelation && Number.isInteger(id) && id > 0 && this.canOpen(idRelation.resource) ? { link: `/${idRelation.resource}/${id}` } : {}),
        });
      }
    };

    if (record && typeof record === 'object') {
      const entries = Object.entries(record as Record<string, unknown>);
      if (resource === 'employees') {
        const priority = ['id', 'nombres', 'apellidos'];
        entries.sort(([keyA], [keyB]) => {
          const indexA = priority.indexOf(keyA);
          const indexB = priority.indexOf(keyB);
          return (indexA < 0 ? priority.length : indexA) - (indexB < 0 ? priority.length : indexB);
        });
      }
      for (const [key, value] of entries) visit(value, key);
    }
    return rows;
  }

  /** Convierte valores técnicos (enums, booleanos, fechas) a texto legible en español. */
  private displayValue(name: string, value: unknown, resource: DetailResource): string {
    if (typeof value === 'boolean') return value ? 'Sí' : 'No';
    const text = String(value);
    switch (name) {
      case 'rol': return roleLabel(text);
      case 'tipo': return maintenanceTypeLabel(text);
      case 'estado':
        return resource === 'maintenances' ? maintenanceStatusLabel(text) : assetStatusLabel(text);
    }
    if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(text)) return text.slice(0, 16).replace('T', ' ');
    return text;
  }

  private scalar(value: unknown): string {
    if (value === null || value === undefined) return '\u2014';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  /** Solo se enlaza a páginas que el rol puede abrir. */
  private canOpen(resource: DetailResource): boolean {
    if (resource === 'assets') return true;
    return this.auth.isRol(resource === 'users' ? [Rol.ADMIN] : [Rol.ADMIN, Rol.GESTOR]);
  }

  private relation(name: string): { label: string; resource: DetailResource } | undefined {
    const relations: Record<string, { label: string; resource: DetailResource }> = {
      departamento: { label: 'Departamento', resource: 'departments' },
      empleado: { label: 'Empleado', resource: 'employees' },
      activo: { label: 'Activo', resource: 'assets' },
      categoria: { label: 'Categoría', resource: 'categories' },
      usuario: { label: 'Usuario', resource: 'users' },
      user: { label: 'Usuario', resource: 'users' },
    };
    return relations[name.toLowerCase()];
  }

  private idRelation(name: string): { label: string; resource: DetailResource } | undefined {
    const match = /^(departamento|empleado|activo|categoria|usuario)Id$/i.exec(name);
    if (!match) return undefined;
    return this.relation(match[1]);
  }

  private relatedName(record: Record<string, unknown>): string {
    const fullName = [record['nombres'], record['apellidos']]
      .filter((part): part is string => typeof part === 'string' && part.length > 0)
      .join(' ');
    const name = record['nombreCompleto'] ?? (fullName || record['nombre'] || record['username']);
    return typeof name === 'string' ? name : '';
  }

  private label(path: string): string {
    const labels: Record<string, string> = {
      id: 'ID', username: 'Usuario', email: 'Correo electrónico', rol: 'Rol', activo: 'Activo',
      nombres: 'Nombres', apellidos: 'Apellidos', nombreCompleto: 'Nombre completo', cedula: 'Cédula',
      cargo: 'Cargo', codigo: 'Código', nombre: 'Nombre', edificio: 'Edificio', piso: 'Piso',
      presupuestoMaximo: 'Presupuesto máximo', valorActualActivos: 'Valor actual en activos', creado: 'Creado',
      modificado: 'Modificado', codigoInventario: 'Código de inventario', costoAdquisicion: 'Costo de adquisición',
      moneda: 'Moneda', estado: 'Estado', marca: 'Marca', modelo: 'Modelo', numeroSerie: 'Número de serie',
      fechaAdquisicion: 'Fecha de adquisición', finGarantia: 'Fin de garantía', vidaUtilAnios: 'Vida útil (años)',
      tasaDepreciacionAnual: 'Depreciación anual (%)', stockMinimo: 'Stock mínimo', tipo: 'Tipo',
      descripcion: 'Descripción', fechaReporte: 'Fecha de reporte', fechaResolucion: 'Fecha de resolución',
      departamentoId: 'Departamento', empleadoId: 'Empleado', activoId: 'Activo', categoriaId: 'Categoría',
    };
    const key = path.split('.').at(-1) ?? path;
    if (labels[key]) return labels[key];
    return path
      .split('.')
      .map((part) => part.replace(/([a-z0-9])([A-Z])/g, '$1 $2').replace(/[_-]/g, ' '))
      .join(' / ')
      .replace(/\b\w/g, (letter) => letter.toUpperCase());
  }
}
