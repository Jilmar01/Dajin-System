import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { Rol } from '../../../models/rol';
import { UserRequest, UserResponse } from '../user.model';
import { UserService } from '../user.service';
import { EmployeeResponse } from '../../employee/employee.model';
import { EmployeeService } from '../../employee/employee.service';
import { roleLabel } from '../../../shared/labels';

@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule],
  templateUrl: './user-form.html',
  styleUrl: './user-form.css',
})
export class UserForm implements OnChanges, OnInit {
  private readonly userService = inject(UserService);
  private readonly employeeService = inject(EmployeeService);

  @Output() submitted = new EventEmitter<UserRequest>();
  @Output() cancelled = new EventEmitter<void>();
  @Input() user: UserResponse | null = null;

  readonly isSubmitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly roles = Object.values(Rol);
  readonly Rol = Rol;
  private readonly employees = signal<EmployeeResponse[]>([]);
  private readonly users = signal<UserResponse[]>([]);
  private readonly editedUserId = signal<number | null>(null);
  private readonly linkedEmployeeId = signal<number | null>(null);
  /** Empleados sin cuenta, más el que ya está vinculado al usuario que se edita. */
  readonly availableEmployees = computed(() => {
    const linkedIds = new Set(
      this.users()
        .filter((user) => user.id !== this.editedUserId())
        .map((user) => user.empleadoId),
    );
    return this.employees().filter((employee) =>
      !linkedIds.has(employee.id) && (employee.activo || employee.id === this.linkedEmployeeId()));
  });
  readonly isLoadingEmployees = signal(false);
  readonly employeeLoadError = signal<string | null>(null);

  readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.minLength(6)] }),
    rol: new FormControl<Rol>(Rol.EMPLEADO, { nonNullable: true, validators: [Validators.required] }),
    empleadoId: new FormControl<number | null>(null),
    activo: new FormControl(true, { nonNullable: true }),
  });

  ngOnInit(): void {
    this.syncEmployeeLinkValidation();
    this.isLoadingEmployees.set(true);
    forkJoin({
      employees: this.employeeService.getEmployees(true),
      users: this.userService.getUsers(),
    }).pipe(finalize(() => this.isLoadingEmployees.set(false))).subscribe({
      next: ({ employees, users }) => {
        this.users.set(users);
        this.employees.set(employees);
      },
      error: (error: Error) => this.employeeLoadError.set(error.message || 'No se pudieron cargar los empleados.'),
    });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['user']) return;

    this.editedUserId.set(this.user?.id ?? null);
    this.linkedEmployeeId.set(this.user?.empleadoId ?? null);
    this.form.controls.password.setValidators(this.user ? [Validators.minLength(6)] : [Validators.required, Validators.minLength(6)]);
    this.form.controls.password.updateValueAndValidity();
    this.formError.set(null);
    this.form.reset({
      username: this.user?.username ?? '',
      email: this.user?.email ?? '',
      password: '',
      rol: this.user?.rol ?? Rol.EMPLEADO,
      empleadoId: this.user?.empleadoId ?? null,
      activo: this.user?.activo ?? true,
    });
    this.syncEmployeeLinkValidation();
  }

  onRoleChange(): void {
    this.syncEmployeeLinkValidation();
  }

  /** Al crear una cuenta, propone el usuario a partir del empleado, salvo que ya se haya escrito uno. */
  onEmployeeChange(): void {
    const username = this.form.controls.username;
    if (this.user || (username.dirty && username.value.trim())) return;

    const employee = this.employees().find(({ id }) => id === this.form.controls.empleadoId.value);
    if (employee) username.reset(this.suggestUsername(employee));
  }

  isEmployeeRole(): boolean {
    return this.form.controls.rol.value === Rol.EMPLEADO;
  }

  roleLabel(role: Rol): string {
    return roleLabel(role);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const password = values.password;
    const request: UserRequest = {
      username: values.username.trim(),
      email: values.email.trim(),
      rol: values.rol,
      empleadoId: values.empleadoId,
      ...(this.user ? { activo: values.activo } : {}),
      ...(password ? { password } : {}),
    };

    this.formError.set(null);
    this.isSubmitting.set(true);

    const saveRequest = this.user
      ? this.userService.updateUser(this.user.id, request)
      : this.userService.addUser(request);

    saveRequest
      .pipe(
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => this.submitted.emit(request),
        error: (error: Error) => {
          this.formError.set(error.message || (this.user ? 'No se pudo actualizar el usuario.' : 'No se pudo crear el usuario.'));
        }
      });
  }

  /** Primer nombre, en minúsculas y sin tildes. Ej. "José Luis" -> "jose"; agrega un número si ya existe. */
  private suggestUsername(employee: EmployeeResponse): string {
    const base = employee.nombres
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase()
      .split(/\s+/)[0];
    const taken = new Set(this.users().map((user) => user.username.toLowerCase()));

    let username = base;
    for (let number = 2; taken.has(username); number++) username = `${base}${number}`;
    return username;
  }

  private syncEmployeeLinkValidation(): void {
    const employeeControl = this.form.controls.empleadoId;
    if (this.isEmployeeRole()) {
      employeeControl.setValidators([Validators.required]);
    } else {
      employeeControl.clearValidators();
      // Gestores y administradores conservan el empleado que ya tenían vinculado.
      employeeControl.setValue(this.user?.empleadoId ?? null, { emitEvent: false });
      this.employeeLoadError.set(null);
    }
    employeeControl.updateValueAndValidity({ emitEvent: false });
  }
}
