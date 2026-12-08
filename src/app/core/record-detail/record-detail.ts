import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { finalize, Observable } from 'rxjs';
import { AssetService } from '../../features/asset/asset.service';
import { CategoryService } from '../../features/category/category.service';
import { DepartmentService } from '../../features/department/department.service';
import { EmployeeService } from '../../features/employee/employee.service';
import { MaintenanceService } from '../../features/maintenance/maintenance.service';
import { UserService } from '../../features/user/user.service';

type DetailResource = 'users' | 'employees' | 'categories' | 'departments' | 'assets' | 'maintenances';

interface DetailRow {
  label: string;
  value: string;
  link?: string;
}

@Component({
  selector: 'app-record-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './record-detail.html',
  styleUrl: './record-detail.css',
})
export class RecordDetail implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly users = inject(UserService);
  private readonly employees = inject(EmployeeService);
  private readonly categories = inject(CategoryService);
  private readonly departments = inject(DepartmentService);
  private readonly assets = inject(AssetService);
  private readonly maintenances = inject(MaintenanceService);

  readonly title = signal('Record details');
  readonly rows = signal<DetailRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    const resource = this.route.snapshot.data['detailResource'] as DetailResource | undefined;
    this.title.set(this.route.snapshot.data['detailTitle'] ?? 'Record details');

    if (!Number.isInteger(id) || id < 1 || !resource) {
      this.error.set('The requested record could not be identified.');
      this.loading.set(false);
      return;
    }

    this.load(resource, id).pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (record) => this.rows.set(this.formatRecord(record, resource)),
      error: (err: Error) => this.error.set(err.message || 'Could not load record details.'),
    });
  }

  goBack(): void {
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
      default: throw new Error('Unsupported details resource.');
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
          ...(Number.isInteger(id) && id > 0 ? { link: `/${relation.resource}/${id}` } : {}),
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
          value: String(value),
          ...(idRelation && Number.isInteger(id) && id > 0 ? { link: `/${idRelation.resource}/${id}` } : {}),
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

  private scalar(value: unknown): string {
    if (value === null || value === undefined) return '\u2014';
    if (typeof value === 'object') return JSON.stringify(value);
    return String(value);
  }

  private relation(name: string): { label: string; resource: DetailResource } | undefined {
    const relations: Record<string, { label: string; resource: DetailResource }> = {
      departamento: { label: 'Department', resource: 'departments' },
      empleado: { label: 'Employee', resource: 'employees' },
      activo: { label: 'Asset', resource: 'assets' },
      categoria: { label: 'Category', resource: 'categories' },
      usuario: { label: 'User', resource: 'users' },
      user: { label: 'User', resource: 'users' },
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
      id: 'ID', username: 'Username', email: 'Email address', rol: 'Role', activo: 'Active',
      nombres: 'First name', apellidos: 'Last name', nombreCompleto: 'Full name', cedula: 'National ID',
      cargo: 'Position', codigo: 'Code', nombre: 'Name', edificio: 'Building', piso: 'Floor',
      presupuestoMaximo: 'Maximum budget', valorActualActivos: 'Current asset value', creado: 'Created',
      modificado: 'Updated', codigoInventario: 'Inventory code', costoAdquisicion: 'Acquisition cost',
      moneda: 'Currency', estado: 'Status', marca: 'Brand', modelo: 'Model', numeroSerie: 'Serial number',
      fechaAdquisicion: 'Acquisition date', finGarantia: 'Warranty expiration date', vidaUtilAnios: 'Useful life (years)',
      tasaDepreciacionAnual: 'Annual depreciation rate', stockMinimo: 'Minimum stock', tipo: 'Type',
      descripcion: 'Description', fechaReporte: 'Reported date', fechaResolucion: 'Resolution date',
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
