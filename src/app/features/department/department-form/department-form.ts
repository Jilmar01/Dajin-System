import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { DepartmentRequest, DepartmentResponse } from '../department.model';
import { DepartmentService } from '../department.service';
import { finalize } from 'rxjs';
import { CODE_PREFIX, generateNextCode } from '../../../shared/code-generator';

@Component({
  selector: 'app-department-form',
  imports: [ReactiveFormsModule],
  templateUrl: './department-form.html',
  styleUrl: './department-form.css',
})
export class DepartmentForm implements OnInit, OnChanges {
  private readonly departmentService = inject(DepartmentService);

  @Input() department: DepartmentResponse | null = null;

  @Output() submitted = new EventEmitter<DepartmentRequest>();
  @Output() cancelled = new EventEmitter<void>();

  readonly isSubmitting = signal(false);
  readonly isGeneratingCode = signal(false);
  readonly formError = signal<string | null>(null);
  private existingCodes: string[] | null = null;

  readonly form = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    edificio: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    piso: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    presupuestoMaximo: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
  });

  ngOnInit(): void {
    if (this.department) return;
    this.isGeneratingCode.set(true);
    this.departmentService.getDepartment()
      .pipe(finalize(() => this.isGeneratingCode.set(false)))
      .subscribe({
        next: (departments) => {
          this.existingCodes = departments.map((department) => department.codigo);
          this.assignGeneratedCode();
        },
        error: () => {
          this.existingCodes = [];
          this.assignGeneratedCode();
        },
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['department']) return;

    if (this.department) {
      this.form.reset({
        codigo: this.department.codigo,
        nombre: this.department.nombre,
        edificio: this.department.edificio,
        piso: this.department.piso,
        presupuestoMaximo: this.department.presupuestoMaximo,
      });
      return;
    }

    this.form.reset({ codigo: '', nombre: '', edificio: '', piso: '', presupuestoMaximo: null });
    this.assignGeneratedCode();
  }

  /** Asigna el siguiente código de departamento disponible (solo al crear). */
  private assignGeneratedCode(): void {
    if (this.department || !this.existingCodes) return;
    this.form.controls.codigo.setValue(generateNextCode(CODE_PREFIX.department, this.existingCodes, 3));
  }

  submit(): void {
    if (this.form.invalid || this.isGeneratingCode()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.presupuestoMaximo === null) return;

    const request: DepartmentRequest = {
      codigo: values.codigo.trim(),
      nombre: values.nombre.trim(),
      edificio: values.edificio.trim(),
      piso: values.piso.trim(),
      presupuestoMaximo: values.presupuestoMaximo,
      valorActualActivos: this.department?.valorActualActivos ?? 0,
    };

    this.formError.set(null);
    this.isSubmitting.set(true);

    const saveRequest = this.department
      ? this.departmentService.updateDepartment(this.department.id, request)
      : this.departmentService.addDepartment(request);

    saveRequest
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.submitted.emit(request),
        error: (error: Error) => {
          this.formError.set(
            error.message || (this.department ? 'No se pudo actualizar el departamento.' : 'No se pudo crear el departamento.'),
          );
        },
      });
  }
}
