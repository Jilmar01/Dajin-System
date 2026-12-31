import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { DepartmentResponse } from '../../department/department.model';
import { DepartmentService } from '../../department/department.service';
import { EmployeeRequest, EmployeeResponse } from '../employee.model';
import { EmployeeService } from '../employee.service';
import { ecuadorianIdValidator } from '../../../shared/cedula.validator';

@Component({
  selector: 'app-employee-form',
  imports: [ReactiveFormsModule],
  templateUrl: './employee-form.html',
  styleUrl: './employee-form.css',
})
export class EmployeeForm implements OnInit, OnChanges {
  private readonly employeeService = inject(EmployeeService);
  private readonly departmentService = inject(DepartmentService);

  @Input() employee: EmployeeResponse | null = null;
  @Output() submitted = new EventEmitter<EmployeeRequest>();
  @Output() cancelled = new EventEmitter<void>();

  readonly isSubmitting = signal(false);
  readonly isLoadingDepartments = signal(true);
  readonly formError = signal<string | null>(null);
  readonly departmentError = signal<string | null>(null);
  readonly departments = signal<DepartmentResponse[]>([]);

  readonly form = new FormGroup({
    cedula: new FormControl('', { nonNullable: true, validators: [Validators.required, ecuadorianIdValidator] }),
    nombres: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    apellidos: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    cargo: new FormControl('', { nonNullable: true }),
    departamentoId: new FormControl<number | null>(null, Validators.required),
    activo: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.departmentService.getDepartment()
      .pipe(finalize(() => this.isLoadingDepartments.set(false)))
      .subscribe({
        next: (departments) => this.departments.set(departments),
        error: (error: Error) => this.departmentError.set(error.message || 'No se pudieron cargar los departamentos.'),
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['employee']) return;

    this.formError.set(null);
    this.form.reset({
      cedula: this.employee?.cedula ?? '',
      nombres: this.employee?.nombres ?? '',
      apellidos: this.employee?.apellidos ?? '',
      cargo: this.employee?.cargo ?? '',
      departamentoId: this.employee?.departamento.id ?? null,
      activo: this.employee?.activo ?? true,
    });
  }

  submit(): void {
    if (this.form.invalid || this.isLoadingDepartments()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.departamentoId === null) return;

    const request: EmployeeRequest = {
      cedula: values.cedula.trim(),
      nombres: values.nombres.trim(),
      apellidos: values.apellidos.trim(),
      cargo: values.cargo.trim(),
      departamentoId: values.departamentoId,
      activo: values.activo,
    };

    this.formError.set(null);
    this.isSubmitting.set(true);
    const saveRequest = this.employee
      ? this.employeeService.updateEmployee(this.employee.id, request)
      : this.employeeService.addEmployee(request);

    saveRequest.pipe(finalize(() => this.isSubmitting.set(false))).subscribe({
      next: () => this.submitted.emit(request),
      error: (error: Error) => {
        this.formError.set(error.message || (this.employee ? 'No se pudo actualizar el empleado.' : 'No se pudo crear el empleado.'));
      },
    });
  }
}
