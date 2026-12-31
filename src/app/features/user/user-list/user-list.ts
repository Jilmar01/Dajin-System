import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { UserService } from '../user.service';
import { catchError, finalize, Observable, of } from 'rxjs';
import { UserResponse } from '../user.model';
import { AsyncPipe } from '@angular/common';
import { UserForm } from '../user-form/user-form';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { Router } from '@angular/router';
import { Modal } from '../../../shared/modal/modal';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { roleLabel } from '../../../shared/labels';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../../shared/page-size/page-size';

@Component({
  imports: [AsyncPipe, UserForm, Modal, PageSize],
  selector: 'app-user-list',
  styleUrl: './user-list.css',
  templateUrl: './user-list.html',
})
export class UserList implements OnInit {
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  readonly isAdmin = computed(() => this.authService.isRol([Rol.ADMIN]));

  users$!: Observable<UserResponse[]>;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);
  readonly formModalOpen = signal(false);
  readonly selectedUser = signal<UserResponse | null>(null);
  readonly deletingUserId = signal<number | null>(null);

  ngOnInit(): void {
    this.getUsers();
  }

  getUsers(): void {
    this.currentPage.set(1);
    this.loading.set(true);
    this.users$ = this.userService.getUsers().pipe(
      catchError(err => {
        this.error.set(err.message || 'No se pudieron cargar los usuarios.');
        return of([]);
      }),
      finalize(() => this.loading.set(false))
    );
  }

  openCreateModal(): void {
    if (!this.isAdmin()) return;
    this.selectedUser.set(null);
    this.formModalOpen.set(true);
  }

  openEditModal(user: UserResponse): void {
    if (!this.isAdmin()) return;
    this.selectedUser.set(user);
    this.formModalOpen.set(true);
  }

  viewUser(user: UserResponse): void {
    void this.router.navigate(['/users', user.id]);
  }

  roleLabel(role: Rol): string {
    return roleLabel(role);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
    this.selectedUser.set(null);
  }

  onUserSubmitted(): void {
    this.closeFormModal();
    this.getUsers();
  }

  async deleteUser(user: UserResponse): Promise<void> {
    if (!this.isAdmin() || this.deletingUserId() !== null) return;

    const confirmed = await this.confirm.ask({
      title: 'Eliminar usuario',
      message: `¿Deseas eliminar al usuario "${user.username}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
    });
    if (!confirmed) return;

    this.error.set(null);
    this.deletingUserId.set(user.id);
    this.userService.deleteUser(user.id)
      .pipe(finalize(() => this.deletingUserId.set(null)))
      .subscribe({
        next: () => this.getUsers(),
        error: (err: Error) => this.error.set(err.message || 'No se pudo eliminar el usuario.'),
      });
  }

  totalPages(totalUsers: number): number {
    return Math.max(1, Math.ceil(totalUsers / this.pageSize()));
  }

  changePage(page: number, totalUsers: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalUsers)));
  }

  firstVisibleUser(totalUsers: number): number {
    return totalUsers === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleUser(totalUsers: number): number {
    return Math.min(this.currentPage() * this.pageSize(), totalUsers);
  }
}
