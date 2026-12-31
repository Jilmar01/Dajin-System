import { CurrencyPipe, DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { finalize } from 'rxjs';
import { AssetDepreciationRow } from '../asset/asset.model';
import { AssetService } from '../asset/asset.service';
import { DEFAULT_PAGE_SIZE, PageSize } from '../../shared/page-size/page-size';
import { LEGAL_RATES, LEGAL_RATES_SOURCES, PRICES_CHECKED_ON, REFERENCE_PRODUCTS } from './depreciation.reference';

/** Depreciación de todos los activos, productos reales de referencia y tasas legales. */
@Component({
  selector: 'app-depreciation',
  imports: [CurrencyPipe, DatePipe, DecimalPipe, PageSize, RouterLink],
  templateUrl: './depreciation.html',
  styleUrl: './depreciation.css',
})
export class DepreciationPage implements OnInit {
  private readonly assets = inject(AssetService);

  readonly rows = signal<AssetDepreciationRow[]>([]);
  readonly loading = signal(true);
  readonly error = signal<string | null>(null);

  readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  readonly currentPage = signal(1);
  readonly totalPages = computed(() => Math.max(1, Math.ceil(this.rows().length / this.pageSize())));
  readonly firstRow = computed(() => (this.currentPage() - 1) * this.pageSize());
  readonly visibleRows = computed(() => this.rows().slice(this.firstRow(), this.firstRow() + this.pageSize()));

  readonly legalRates = LEGAL_RATES;
  readonly legalSources = LEGAL_RATES_SOURCES;
  readonly pricesCheckedOn = PRICES_CHECKED_ON;

  /** Cada producto con lo que pierde por año y su valor al terminar el primero y el segundo. */
  readonly products = REFERENCE_PRODUCTS.map((product) => {
    const rate = LEGAL_RATES.find(({ id }) => id === product.tasaId)!;
    const yearly = (product.precio * rate.tasa) / 100;
    return { ...product, rate, yearly, afterOne: product.precio - yearly, afterTwo: product.precio - yearly * 2 };
  });

  readonly totals = computed(() =>
    this.rows().reduce(
      (total, row) => ({
        cost: total.cost + row.costoAdquisicion,
        depreciated: total.depreciated + row.depreciacionAcumulada,
        value: total.value + row.valorActual,
      }),
      { cost: 0, depreciated: 0, value: 0 },
    ),
  );

  ngOnInit(): void {
    this.assets.getDepreciations().pipe(finalize(() => this.loading.set(false))).subscribe({
      next: (rows) => this.rows.set(rows),
      error: (err: Error) => this.error.set(err.message || 'No se pudo cargar la depreciación.'),
    });
  }
}
