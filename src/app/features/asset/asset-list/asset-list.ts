import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AssetFilters, AssetResponse } from '../asset.model';
import { catchError, finalize, Observable, of } from 'rxjs';
import { AssetService } from '../asset.service';
import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { AssetStatus } from '../asset.status';
import { AssetForm } from '../asset-form/asset-form';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { DepartmentService } from '../../department/department.service';
import { DepartmentResponse } from '../../department/department.model';
import { FormsModule } from '@angular/forms';

@Component({
  imports: [AsyncPipe, CurrencyPipe, FormsModule, AssetForm],
  selector: 'app-asset-list',
  styleUrl: './asset-list.css',
  templateUrl: './asset-list.html',
})
export class AssetList implements OnInit {
  private readonly assetService = inject(AssetService);
  private readonly departmentService = inject(DepartmentService);
  private readonly authService = inject(AuthService);
  readonly isAdmin = computed(() => this.authService.isRol([Rol.ADMIN]));
  readonly AssetStatus = AssetStatus;

  assets$!: Observable<AssetResponse[]>;
  departments$!: Observable<DepartmentResponse[]>;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  readonly pageSize = 5;
  readonly currentPage = signal(1);
  readonly openStatusMenuId = signal<number | null>(null);
  readonly updatingStatusAssetId = signal<number | null>(null);
  readonly deletingAssetId = signal<number | null>(null);
  readonly statuses = Object.values(AssetStatus);
  selectedStatus: AssetStatus | '' = '';
  selectedDepartmentId: number | '' = '';
  readonly formModalOpen = signal(false);

  ngOnInit(): void {
    this.departments$ = this.departmentService.getDepartment().pipe(
      catchError(() => of([]))
    );
    this.getAssets();
  }

  openCreateModal(): void {
    if (!this.isAdmin()) return;
    this.formModalOpen.set(true);
  }

  closeFormModal(): void {
    this.formModalOpen.set(false);
  }

  onAssetSubmitted(): void {
    this.closeFormModal();
    this.getAssets();
  }

  getAssets(): void {
    this.loadAssets({});
  }

  applyFilters(): void {
    const filters: AssetFilters = {};
    if (this.selectedStatus) {
      filters.estado = this.selectedStatus;
    }
    if (this.selectedDepartmentId !== '') {
      filters.departamentoId = this.selectedDepartmentId;
    }
    this.loadAssets(filters);
  }

  private loadAssets(filters: AssetFilters): void {
    this.currentPage.set(1);
    this.error.set(null);
    this.loading.set(true);
    this.assets$ = this.assetService.filterAssets(filters).pipe(
      catchError(err => {
        this.error.set(err.message || 'Could not load assets.');
        return of([]);
      }),
      finalize(() => this.loading.set(false))
    );
  }

  totalPages(totalAssets: number): number {
    return Math.max(1, Math.ceil(totalAssets / this.pageSize));
  }

  changePage(page: number, totalAssets: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalAssets)));
  }

  firstVisibleAsset(totalAssets: number): number {
    return totalAssets === 0 ? 0 : (this.currentPage() - 1) * this.pageSize + 1;
  }

  lastVisibleAsset(totalAssets: number): number {
    return Math.min(this.currentPage() * this.pageSize, totalAssets);
  }

  shouldOpenStatusMenuAbove(rowIndex: number, totalAssets: number): boolean {
    const remainingAssets = totalAssets - (this.currentPage() - 1) * this.pageSize;
    const visibleRows = Math.min(this.pageSize, remainingAssets);
    return rowIndex >= Math.max(0, visibleRows - 2);
  }

  statusLabel(status: AssetStatus): string {
    switch (status) {
      case AssetStatus.ASSIGNED:
        return 'Assigned';
      case AssetStatus.AVAILABLE:
        return 'Available';
      case AssetStatus.IN_MAINTENANCE:
        return 'In Maintenance';
      case AssetStatus.RETIRED:
        return 'Retired';
      default:
        return status;
    }
  }

  changeAssetStatus(asset: AssetResponse, status: AssetStatus): void {
    if (!this.isAdmin()) return;
    if (this.updatingStatusAssetId() !== null || asset.estado === status) {
      return;
    }

    this.error.set(null);
    this.openStatusMenuId.set(null);
    this.updatingStatusAssetId.set(asset.id);

    this.assetService.updateStatusAssets(asset.id, status)
      .pipe(finalize(() => this.updatingStatusAssetId.set(null)))
      .subscribe({
        next: updatedAsset => {
          asset.estado = updatedAsset.estado;
        },
        error: (err: Error) => {
          this.error.set(err.message || 'Could not update the asset status.');
        },
      });
  }

  deleteAsset(asset: AssetResponse): void {
    if (!this.isAdmin() || this.deletingAssetId() !== null) {
      return;
    }

    const confirmed = window.confirm(`¿Eliminar el activo "${asset.nombre}"? Esta acción no se puede deshacer.`);
    if (!confirmed) {
      return;
    }

    this.error.set(null);
    this.deletingAssetId.set(asset.id);
    this.assetService.deleteAsset(asset.id)
      .pipe(finalize(() => this.deletingAssetId.set(null)))
      .subscribe({
        next: () => this.applyFilters(),
        error: (err: Error) => {
          this.error.set(err.message || 'Could not delete the asset.');
        },
      });
  }
}
