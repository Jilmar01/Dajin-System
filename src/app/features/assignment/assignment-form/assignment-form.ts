import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { AssetResponse } from '../../asset/asset.model';
import { AssetService } from '../../asset/asset.service';
import { AssetStatus } from '../../asset/asset.status';
import { EmployeeDirectoryEntry } from '../../employee/employee.model';
import { EmployeeService } from '../../employee/employee.service';
import { AssignmentRequest } from '../assignment.model';
import { AssignmentService } from '../assignment.service';

@Component({
  selector: 'app-assignment-form',
  imports: [ReactiveFormsModule],
  templateUrl: './assignment-form.html',
  styleUrl: './assignment-form.css',
})
export class AssignmentForm implements OnInit {
  private readonly assignmentService = inject(AssignmentService);
  private readonly assetService = inject(AssetService);
  private readonly employeeService = inject(EmployeeService);

  @Output() submitted = new EventEmitter<AssignmentRequest>();
  @Output() cancelled = new EventEmitter<void>();

  readonly isSubmitting = signal(false);
  readonly isLoadingOptions = signal(true);
  readonly formError = signal<string | null>(null);
  readonly assetOptionsError = signal<string | null>(null);
  readonly employeeOptionsError = signal<string | null>(null);
  readonly availableAssets = signal<AssetResponse[]>([]);
  readonly employees = signal<EmployeeDirectoryEntry[]>([]);

  readonly form = new FormGroup({
    activoId: new FormControl<number | null>(null, Validators.required),
    empleadoId: new FormControl<number | null>(null, Validators.required),
    fechaAsignacion: new FormControl(this.todayIsoDate(), { nonNullable: true }),
    esPrestamo: new FormControl(false, { nonNullable: true }),
    fechaLimiteDevolucion: new FormControl('', { nonNullable: true }),
    observaciones: new FormControl('', { nonNullable: true }),
  });

  readonly today = this.todayIsoDate();

  /** Un activo no se puede entregar antes de haberlo comprado. */
  minAssignmentDate(): string | null {
    const id = this.form.controls.activoId.value;
    return this.availableAssets().find((asset) => asset.id === id)?.fechaAdquisicion?.slice(0, 10) ?? null;
  }

  /** La fecha límite solo existe, y es obligatoria, en los préstamos. */
  onLoanChange(): void {
    const limit = this.form.controls.fechaLimiteDevolucion;
    if (this.form.controls.esPrestamo.value) {
      limit.setValidators([Validators.required]);
    } else {
      limit.clearValidators();
      limit.reset('');
    }
    limit.updateValueAndValidity();
  }

  ngOnInit(): void {
    forkJoin({
      assets: this.assetService.getAssets().pipe(
        catchError((error) => {
          this.assetOptionsError.set(this.errorText(error, 'No se pudieron cargar los activos disponibles.'));
          return of([] as AssetResponse[]);
        }),
      ),
      employees: this.employeeService.getEmployeeDirectory().pipe(
        catchError((error) => {
          this.employeeOptionsError.set(this.errorText(error, 'No se pudieron cargar los empleados.'));
          return of([] as EmployeeDirectoryEntry[]);
        }),
      ),
    })
      .pipe(finalize(() => this.isLoadingOptions.set(false)))
      .subscribe({
        next: (options) => {
          // Regla de negocio: solo se pueden asignar activos en estado DISPONIBLE
          this.availableAssets.set(
            options.assets.filter((asset) => asset.estado === AssetStatus.AVAILABLE),
          );
          this.employees.set(options.employees);
        },
      });
  }

  submit(): void {
    if (this.form.invalid || this.isLoadingOptions()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.activoId === null || values.empleadoId === null) {
      return;
    }

    const request: AssignmentRequest = {
      activoId: Number(values.activoId),
      empleadoId: Number(values.empleadoId),
      ...(values.fechaAsignacion ? { fechaAsignacion: values.fechaAsignacion } : {}),
      ...(values.esPrestamo ? { esPrestamo: true, fechaLimiteDevolucion: values.fechaLimiteDevolucion } : {}),
      ...(values.observaciones.trim() ? { observaciones: values.observaciones.trim() } : {}),
    };

    this.formError.set(null);
    this.isSubmitting.set(true);

    this.assignmentService
      .createAssignment(request)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.submitted.emit(request),
        error: (error) =>
          this.formError.set(this.errorText(error, 'No se pudo registrar la asignación.')),
      });
  }

  private todayIsoDate(): string {
    const now = new Date();
    return new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().split('T')[0];
  }

  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return typeof message === 'string' && message.trim() ? message : error.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
  }
}
