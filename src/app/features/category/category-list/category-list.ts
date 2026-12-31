import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { CategoryService } from '../category.service';
import { catchError, finalize, Observable, of } from 'rxjs';
import { CategoryResponse } from '../category.model';
import { AsyncPipe } from '@angular/common';
import { CategoryForm } from '../category-form/category-form';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { Router } from '@angular/router';
import { Modal } from '../../../shared/modal/modal';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../../shared/page-size/page-size';

@Component({
  imports: [AsyncPipe, CategoryForm, Modal, PageSize],
  selector: 'app-category-list',
  styleUrl: './category-list.css',
  templateUrl: './category-list.html',
})
export class CategoryList implements OnInit {
  private readonly categoryService = inject(CategoryService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  readonly isAdmin = computed(() => this.authService.isRol([Rol.ADMIN]));

  categories$!: Observable<CategoryResponse[]>;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  readonly formModalOpen = signal(false);
  readonly selectedCategory = signal<CategoryResponse | null>(null);
  readonly deletingCategoryId = signal<number | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);

  ngOnInit(): void {
    this.getCategories();
  }

  openCreateModal(): void {
    if (!this.isAdmin()) return;
    this.selectedCategory.set(null);
    this.formModalOpen.set(true);
  }

  openEditModal(category: CategoryResponse): void {
    if (!this.isAdmin()) return;
    this.selectedCategory.set(category);
    this.formModalOpen.set(true);
  }

  viewCategory(category: CategoryResponse): void {
    void this.router.navigate(['/categories', category.id]);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
    this.selectedCategory.set(null);
  }

  onCategorySubmitted(): void {
    this.error.set(null);
    this.closeFormModal();
    this.getCategories();
  }

  async deleteCategory(category: CategoryResponse): Promise<void> {
    if (!this.isAdmin() || this.deletingCategoryId() !== null) return;

    const confirmed = await this.confirm.ask({
      title: 'Eliminar categoría',
      message: `¿Deseas eliminar la categoría "${category.nombre}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
    });
    if (!confirmed) return;

    this.error.set(null);
    this.deletingCategoryId.set(category.id);
    this.categoryService.deleteCategory(category.id)
      .pipe(finalize(() => this.deletingCategoryId.set(null)))
      .subscribe({
        next: () => this.getCategories(),
        error: (err: Error) => this.error.set(err.message || 'No se pudo eliminar la categoría.'),
      });
  }

  getCategories(): void {
    this.currentPage.set(1);
    this.loading.set(true);
    this.categories$ = this.categoryService.getCategories().pipe(
      catchError(err => {
        this.error.set(err.message || 'No se pudieron cargar las categorías.');
        return of([]);
      }),
      finalize(() => this.loading.set(false))
    );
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
