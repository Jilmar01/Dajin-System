import { AsyncPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { EmployeeForm } from '../employee-form/employee-form';
import { EmployeeDirectoryEntry, EmployeeResponse } from '../employee.model';
import { EmployeeService } from '../employee.service';
import { Router } from '@angular/router';

@Component({
  imports: [AsyncPipe, EmployeeForm],
  selector: 'app-employee-list',
  templateUrl: './employee-list.html',
  styleUrl: './employee-list.css',
})
export class EmployeeList implements OnInit {
  private readonly employeeService = inject(EmployeeService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  readonly isAdmin = computed(() => this.authService.isRol([Rol.ADMIN]));

  adminEmployees$!: Observable<EmployeeResponse[]>;
  directoryEmployees$!: Observable<EmployeeDirectoryEntry[]>;
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly pageSize = 5;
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
      this.adminEmployees$ = this.employeeService.getEmployees().pipe(
        map((records) => {
          records.forEach((employee) => {
            this.employeeRecords.set(employee.id, employee);
          });
          return records;
        }),
        catchError((error: Error) => {
          this.error.set(error.message || 'Could not load employees.');
          return of([] as EmployeeResponse[]);
        }),
        finalize(() => this.loading.set(false)),
      );
    } else {
      this.directoryEmployees$ = this.employeeService.getEmployeeDirectory().pipe(
        catchError((error: Error) => {
          this.error.set(error.message || 'Could not load employees.');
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

  deleteEmployee(employee: EmployeeResponse): void {
    if (!this.isAdmin() || this.deletingEmployeeId() !== null) return;

    const confirmed = window.confirm(`Delete employee "${employee.nombres} ${employee.apellidos}"? This action cannot be undone.`);
    if (!confirmed) return;

    this.error.set(null);
    this.deletingEmployeeId.set(employee.id);
    this.employeeService.deleteEmployee(employee.id)
      .pipe(finalize(() => this.deletingEmployeeId.set(null)))
      .subscribe({
        next: () => this.getEmployees(),
        error: (error: Error) => this.error.set(error.message || 'Could not delete the employee.'),
      });
  }

  totalPages(totalEmployees: number): number {
    return Math.max(1, Math.ceil(totalEmployees / this.pageSize));
  }

  changePage(page: number, totalEmployees: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalEmployees)));
  }

  firstVisibleEmployee(totalEmployees: number): number {
    return totalEmployees === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1;
  }

  lastVisibleEmployee(totalEmployees: number): number {
    return Math.min(this.currentPage() * this.pageSize, totalEmployees);
  }
}
