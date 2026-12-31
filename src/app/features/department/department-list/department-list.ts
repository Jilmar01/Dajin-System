import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { DepartmentService } from '../department.service';
import { DepartmentResponse } from '../department.model';
import { catchError, finalize, Observable, of } from 'rxjs';
import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { DepartmentForm } from '../department-form/department-form';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { Router } from '@angular/router';
import { Modal } from '../../../shared/modal/modal';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../../shared/page-size/page-size';

@Component({
  imports: [AsyncPipe, CurrencyPipe, DepartmentForm, Modal, PageSize],
  selector: 'app-department-list',
  styleUrl: './department-list.css',
  templateUrl: './department-list.html',
})
export class DepartmentList implements OnInit {
  private readonly departmentService = inject(DepartmentService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  readonly isAdmin = computed(() => this.authService.isRol([Rol.ADMIN]));

  departments$!: Observable<DepartmentResponse[]>;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);
  readonly formModalOpen = signal(false);
  readonly selectedDepartment = signal<DepartmentResponse | null>(null);
  readonly deletingDepartmentId = signal<number | null>(null);

  ngOnInit(): void {
    this.getDepartments();
  }

  getDepartments(): void {
    this.currentPage.set(1);
    this.loading.set(true);
    this.departments$ = this.departmentService.getDepartment()
      .pipe(
        catchError(err => {
          this.error.set(err.message || 'No se pudieron cargar los departamentos.');
          return of([]);
        }),
        finalize(() => this.loading.set(false))
      )
  }

  openCreateModal(): void {
    if (!this.isAdmin()) return;
    this.selectedDepartment.set(null);
    this.formModalOpen.set(true);
  }

  openEditModal(department: DepartmentResponse): void {
    if (!this.isAdmin()) return;
    this.selectedDepartment.set(department);
    this.formModalOpen.set(true);
  }

  viewDepartment(department: DepartmentResponse): void {
    void this.router.navigate(['/departments', department.id]);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
    this.selectedDepartment.set(null);
  }

  onDepartmentSubmitted(): void {
    this.error.set(null);
    this.closeFormModal();
    this.getDepartments();
  }

  async deleteDepartment(department: DepartmentResponse): Promise<void> {
    if (!this.isAdmin() || this.deletingDepartmentId() !== null) return;

    const confirmed = await this.confirm.ask({
      title: 'Eliminar departamento',
      message: `¿Deseas eliminar el departamento "${department.nombre}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
    });
    if (!confirmed) return;

    this.error.set(null);
    this.deletingDepartmentId.set(department.id);
    this.departmentService.deleteDepartment(department.id)
      .pipe(finalize(() => this.deletingDepartmentId.set(null)))
      .subscribe({
        next: () => this.getDepartments(),
        error: (err: Error) => this.error.set(err.message || 'No se pudo eliminar el departamento.'),
      });
  }

  totalPages(totalRecords: number): number {
    return Math.max(1, Math.ceil(totalRecords / this.pageSize()));
  }

  changePage(page: number, totalRecords: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalRecords)))
  }

  firstVisibleRecord(totalRecords: number): number {
    return totalRecords === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleRecord(totalRecords: number): number {
    return Math.min(this.currentPage() * this.pageSize(), totalRecords);
  }

}

