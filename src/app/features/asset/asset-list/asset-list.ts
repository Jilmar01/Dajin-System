import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AssetFilters, AssetResponse } from '../asset.model';
import { catchError, finalize, Observable, of } from 'rxjs';
import { AssetService } from '../asset.service';
import { AsyncPipe, CurrencyPipe } from '@angular/common';
import { AssetStatus } from '../asset.status';
import { AssetForm } from '../asset-form/asset-form';
import { AuthService } from '../../../core/auth/auth.service';
import { Rol } from '../../../models/rol';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Modal } from '../../../shared/modal/modal';
import { ConfirmService } from '../../../shared/confirm-dialog/confirm.service';
import { assetStatusLabel } from '../../../shared/labels';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../../shared/page-size/page-size';

@Component({
  imports: [AsyncPipe, CurrencyPipe, FormsModule, AssetForm, Modal, PageSize],
  selector: 'app-asset-list',
  styleUrl: './asset-list.css',
  templateUrl: './asset-list.html',
})
export class AssetList implements OnInit {
  private readonly assetService = inject(AssetService);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly confirm = inject(ConfirmService);
  readonly canManageAssets = computed(() => this.authService.isRol([Rol.ADMIN, Rol.GESTOR]));
  readonly AssetStatus = AssetStatus;

  assets$!: Observable<AssetResponse[]>;
  loading = signal<boolean>(false);
  error = signal<string | null>(null);
  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);
  readonly openStatusMenuId = signal<number | null>(null);
  readonly updatingStatusAssetId = signal<number | null>(null);
  readonly deletingAssetId = signal<number | null>(null);
  readonly statuses = Object.values(AssetStatus);
  selectedStatus: AssetStatus | '' = '';
  readonly formModalOpen = signal(false);
  readonly selectedAsset = signal<AssetResponse | null>(null);

  ngOnInit(): void {
    this.getAssets();
  }

  openCreateModal(): void {
    if (!this.canManageAssets()) return;
    this.selectedAsset.set(null);
    this.formModalOpen.set(true);
  }

  openEditModal(asset: AssetResponse): void {
    if (!this.canManageAssets()) return;
    this.selectedAsset.set(asset);
    this.openStatusMenuId.set(null);
    this.formModalOpen.set(true);
  }

  viewAsset(asset: AssetResponse): void {
    void this.router.navigate(['/assets', asset.id]);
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
    this.loadAssets(filters);
  }

  private loadAssets(filters: AssetFilters): void {
    this.currentPage.set(1);
    this.error.set(null);
    this.loading.set(true);
    this.assets$ = this.assetService.filterAssets(filters).pipe(
      catchError(err => {
        this.error.set(err.message || 'No se pudieron cargar los activos.');
        return of([]);
      }),
      finalize(() => this.loading.set(false))
    );
  }

  totalPages(totalAssets: number): number {
    return Math.max(1, Math.ceil(totalAssets / this.pageSize()));
  }

  changePage(page: number, totalAssets: number): void {
    this.currentPage.set(Math.min(Math.max(page, 1), this.totalPages(totalAssets)));
  }

  firstVisibleAsset(totalAssets: number): number {
    return totalAssets === 0 ? 0 : (this.currentPage() - 1) * this.pageSize() + 1;
  }

  lastVisibleAsset(totalAssets: number): number {
    return Math.min(this.currentPage() * this.pageSize(), totalAssets);
  }

  shouldOpenStatusMenuAbove(rowIndex: number, totalAssets: number): boolean {
    const remainingAssets = totalAssets - (this.currentPage() - 1) * this.pageSize();
    const visibleRows = Math.min(this.pageSize(), remainingAssets);
    return rowIndex >= Math.max(0, visibleRows - 2);
  }

  statusLabel(status: AssetStatus): string {
    return assetStatusLabel(status);
  }

  changeAssetStatus(asset: AssetResponse, status: AssetStatus): void {
    if (!this.canManageAssets()) return;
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
          this.error.set(err.message || 'No se pudo actualizar el estado del activo.');
        },
      });
  }

  async deleteAsset(asset: AssetResponse): Promise<void> {
    if (!this.canManageAssets() || this.deletingAssetId() !== null) {
      return;
    }

    const confirmed = await this.confirm.ask({
      title: 'Eliminar activo',
      message: `¿Deseas eliminar el activo "${asset.nombre}"? Esta acción no se puede deshacer.`,
      confirmText: 'Eliminar',
    });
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
          this.error.set(err.message || 'No se pudo eliminar el activo.');
        },
      });
  }
}
