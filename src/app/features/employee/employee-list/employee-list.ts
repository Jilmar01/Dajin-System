import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { EmployeeForm } from '../employee-form/employee-form';
import { EmployeeDirectoryEntry, EmployeeResponse } from '../employee.model';
import { EmployeeService } from '../employee.service';
import { Router } from '@angular/router';
import { Modal } from '../../../shared/modal/modal';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../../shared/page-size/page-size';

@Component({
  imports: [AsyncPipe, EmployeeForm, Modal, PageSize],
  selector: 'app-employee-list',
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeList implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  readonly isAdmin = computed(() => this.authService.isRol([Rol.ADMIN]));

  adminEmployees$!: Observable<EmployeeResponse[]>;
  directoryEmployees$!: Observable<EmployeeDirectoryEntry[]>;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);
  readonly formModalOpen = signal(false);
  readonly selectedEmployee = signal<EmployeeResponse | null>(null);
  readonly deletingEmployeeId = signal<number | null>(null);
  private readonly employeeRecords = new Map<number, EmployeeResponse>();

  ngOnInit(): void {
    this.getEmployees();
  }

  getEmployees(): void {
    this.currentPage.set(1);
    this.error.set(null);
    this.loading.set(true);
    if (this.isAdmin()) {
      this.employeeRecords.clear();
      this.adminEmployees$ = this.employeeService.getEmployees(true).pipe(
        map((records) => {
          records.forEach((employee) => {
            this.employeeRecords.set(employee.id, employee);
          });
          return records;
        }),
        catchError((error: Error) => {
          this.error.set(error.message || 'No se pudieron cargar los empleados.');
          return of([] as EmployeeResponse[]);
        }),
        finalize(() => this.loading.set(false)),
      );
    } else {
      this.directoryEmployees$ = this.employeeService.getEmployeeDirectory().pipe(
        catchError((error: Error) => {
          this.error.set(error.message || 'No se pudieron cargar los empleados.');
          return of([] as EmployeeDirectoryEntry[]);
        }),
        finalize(() => this.loading.set(false)),
      );
    }
  }

  openCreateModal(): void {
    if (!this.isAdmin()) return;
    this.selectedEmployee.set(null);
    this.formModalOpen.set(true);
  }

  openEditModal(employee: EmployeeResponse): void {
    if (!this.isAdmin()) return;
    const employeeRecord = this.employeeRecords.get(employee.id);
    if (!employeeRecord) return;
    this.selectedEmployee.set(employeeRecord);
    this.formModalOpen.set(true);
  }

  viewEmployee(id: number): void {
    void this.router.navigate(['/employees', id]);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
    this.selectedEmployee.set(null);
  }

  onEmployeeSubmitted(): void {
    this.closeFormModal();
    this.getEmployees();
  }

  async deleteEmployee(employee: EmployeeResponse): Promise<void> {
    if (!this.isAdmin() || this.deletingEmployeeId() !== null) return;

    const confirmed = await this.confirm.ask({
      title: 'Eliminar empleado',
      message: `¿Deseas eliminar al empleado "${employee.nombres} ${employee.apellidos}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
    });
    if (!confirmed) return;

    this.error.set(null);
    this.deletingEmployeeId.set(employee.id);
    this.employeeService.deleteEmployee(employee.id)
      .pipe(finalize(() => this.deletingEmployeeId.set(null)))
      .subscribe({
        next: () => this.getEmployees(),
        error: (error: Error) => this.error.set(error.message || 'No se pudo eliminar el empleado.'),
      });
  }

  totalPages(totalEmployees: number): number {
    return Math.max(1, Math.ceil(totalEmployees / this.pageSize()));
  }

  changePage(page: number, totalEmployees: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalEmployees)));
  }

  firstVisibleEmployee(totalEmployees: number): number {
    return totalEmployees === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleEmployee(totalEmployees: number): number {
    return Math.min(this.currentPage() * this.pageSize(), totalEmployees);
  }
}
