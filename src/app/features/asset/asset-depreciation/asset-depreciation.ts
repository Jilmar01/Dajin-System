import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { AssetDepreciation as Depreciation } from '../asset.model';
import { AssetService } from '../asset.service';

interface DepreciationBar {
  label: string;
  percentage: number;
  value: number;
}

/** Valor del activo año por año, desde la compra hasta hoy. */
@Component({
  selector: 'app-asset-depreciation',
  imports: [CurrencyPipe, DatePipe, DecimalPipe],
  templateUrl: './asset-depreciation.html',
  styleUrl: './asset-depreciation.css',
})
export class AssetDepreciation {
  private readonly assets = inject(AssetService);

  readonly assetId = input.required<number>();

  readonly data = signal<Depreciation | null>(null);
  readonly error = signal<string | null>(null);

  readonly gridLines = [100, 75, 50, 25, 0];

  readonly bars = computed<DepreciationBar[]>(() => {
    const data = this.data();
    if (!data) return [];
    return [
      { label: 'Compra', percentage: 100, value: data.costoAdquisicion },
      ...data.periodos.map((period) => ({
        label: String(period.anio),
        percentage: period.porcentajeRestante,
        value: period.valorEnLibros,
      })),
    ];
  });

  constructor() {
    effect((onCleanup) => {
      const id = this.assetId();
      this.data.set(null);
      this.error.set(null);
      const request = this.assets.getDepreciation(id).subscribe({
        next: (data) => this.data.set(data),
        error: (err: Error) => this.error.set(err.message || 'No se pudo cargar la depreciación.'),
      });
      onCleanup(() => request.unsubscribe());
    });
  }
}
