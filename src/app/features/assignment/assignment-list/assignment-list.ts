import { AsyncPipe, DatePipe } from '@angular/common';
import { HttpErrorResponse } from '@angular/common/http';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { catchError, finalize, Observable, of } from 'rxjs';
import { AssignmentForm } from '../assignment-form/assignment-form';
import { AssignmentResponse } from '../assignment.model';
import { AssignmentService } from '../assignment.service';
import { AssignmentStatus } from '../assignment.status';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { Modal } from '../../../shared/modal/modal';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { assignmentStatusLabel } from '../../../shared/labels';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../../shared/page-size/page-size';

@Component({
  selector: 'app-assignment-list',
  imports: [AsyncPipe, DatePipe, AssignmentForm, Modal, PageSize],
  templateUrl: './assignment-list.html',
  styleUrl: './assignment-list.css',
})
export class AssignmentList implements OnInit {
  private readonly assignmentService = inject(AssignmentService);
  private readonly authService = inject(AuthService);
  private readonly confirm = inject(ConfirmService);
  readonly AssignmentStatus = AssignmentStatus;
  readonly canManageAssignments = computed(() => this.authService.isRol([Rol.ADMIN, Rol.GESTOR]));

  assignments$!: Observable<AssignmentResponse[]>;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);
  readonly returningAssignmentId = signal<number | null>(null);
  readonly formModalOpen = signal(false);

  ngOnInit(): void {
    this.getAssignments();
  }

  openCreateModal(): void {
    if (!this.canManageAssignments()) return;
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
  }

  onAssignmentSubmitted(): void {
    this.closeFormModal();
    this.getAssignments();
  }

  getAssignments(): void {
    this.currentPage.set(1);
    this.error.set(null);
    this.loading.set(true);
    const assignmentsRequest = this.canManageAssignments()
      ? this.assignmentService.getAssignments()
      : this.assignmentService.getMyAssignments();

    this.assignments$ = assignmentsRequest.pipe(
      catchError((err) => {
        this.error.set(this.errorText(err, 'No se pudieron cargar las asignaciones.'));
        return of([]);
      }),
      finalize(() => this.loading.set(false))
    );
  }

  totalPages(totalAssignments: number): number {
    return Math.max(1, Math.ceil(totalAssignments / this.pageSize()));
  }

  changePage(page: number, totalAssignments: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalAssignments)));
  }

  firstVisibleAssignment(totalAssignments: number): number {
    return totalAssignments === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleAssignment(totalAssignments: number): number {
    return Math.min(this.currentPage() * this.pageSize(), totalAssignments);
  }

  statusLabel(status: AssignmentStatus): string {
    return assignmentStatusLabel(status);
  }

  /** Préstamo que sigue activo después de su fecha límite. */
  isOverdue(assignment: AssignmentResponse): boolean {
    if (assignment.estadoAsignacion !== AssignmentStatus.ACTIVE || !assignment.fechaLimiteDevolucion) return false;
    return new Date(`${assignment.fechaLimiteDevolucion}T23:59:59`) < new Date();
  }

  async returnAsset(assignment: AssignmentResponse): Promise<void> {
    if (
      this.returningAssignmentId() !== null ||
      assignment.estadoAsignacion !== AssignmentStatus.ACTIVE
    ) {
      return;
    }

    const confirmed = await this.confirm.ask({
      title: 'Registrar devolución',
      message: `¿Confirmas la devolución del activo "${assignment.activo.nombre}" por parte de ${assignment.empleado.nombres} ${assignment.empleado.apellidos}?`,
      confirmText: 'Registrar devolución',
      tone: 'primary',
    });
    if (!confirmed) return;

    this.error.set(null);
    this.returningAssignmentId.set(assignment.id);

    this.assignmentService
      .returnAssignment(assignment.id)
      .pipe(finalize(() => this.returningAssignmentId.set(null)))
      .subscribe({
        next: (updatedAssignment) => {
          assignment.estadoAsignacion = updatedAssignment.estadoAsignacion;
          assignment.fechaDevolucion = updatedAssignment.fechaDevolucion;
          assignment.activo = updatedAssignment.activo;
        },
        error: (err) => {
          this.error.set(this.errorText(err, 'No se pudo registrar la devolución del activo.'));
        },
      });
  }

  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return typeof message === 'string' && message.trim()
        ? message
        : error.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
  }
}
