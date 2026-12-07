import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CategoryResponse } from '../../category/category.model';
import { CategoryService } from '../../category/category.service';
import { AssetRequest, AssetResponse } from '../asset.model';
import { AssetService } from '../asset.service';

@Component({
  selector: 'app-asset-form',
  imports: [ReactiveFormsModule],
  templateUrl: './asset-form.html',
  styleUrl: './asset-form.css',
})
export class AssetForm implements OnInit, OnChanges {
  private readonly assetService = inject(AssetService);
  private readonly categoryService = inject(CategoryService);

  @Output() submitted = new EventEmitter<AssetRequest>();
  @Output() cancelled = new EventEmitter<void>();
  @Input() asset: AssetResponse | null = null;

  readonly isSubmitting = signal(false);
  readonly isLoadingCategories = signal(true);
  readonly formError = signal<string | null>(null);
  readonly categories = signal<CategoryResponse[]>([]);
  readonly form = new FormGroup({
    codigoInventario: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    marca: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    modelo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    numeroSerie: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    costoAdquisicion: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
    moneda: new FormControl('USD', { nonNullable: true, validators: [Validators.required] }),
    fechaAdquisicion: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    finGarantia: new FormControl('', { nonNullable: true }),
    categoriaId: new FormControl<number | null>(null, Validators.required),
  });

  ngOnInit(): void {
    this.categoryService.getCategories()
      .pipe(finalize(() => this.isLoadingCategories.set(false)))
      .subscribe({
        next: categories => this.categories.set(categories),
        error: error => this.formError.set(this.errorText(error, 'Could not load categories.')),
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['asset']) return;

    if (this.asset) {
      this.form.reset({
        codigoInventario: this.asset.codigoInventario,
        nombre: this.asset.nombre,
        marca: this.asset.marca,
        modelo: this.asset.modelo,
        numeroSerie: this.asset.numeroSerie,
        costoAdquisicion: this.asset.costoAdquisicion,
        moneda: this.asset.moneda,
        fechaAdquisicion: this.asset.fechaAdquisicion?.slice(0, 10) ?? '',
        finGarantia: this.asset.finGarantia?.slice(0, 10) ?? '',
        categoriaId: this.asset.categoria.id,
      });
      return;
    }

    this.form.reset({
      codigoInventario: '', nombre: '', marca: '', modelo: '', numeroSerie: '',
      costoAdquisicion: null, moneda: 'USD', fechaAdquisicion: '', finGarantia: '', categoriaId: null,
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.costoAdquisicion === null || values.categoriaId === null) return;

    const request: AssetRequest = {
      codigoInventario: values.codigoInventario.trim(),
      nombre: values.nombre.trim(),
      marca: values.marca.trim(),
      modelo: values.modelo.trim(),
      numeroSerie: values.numeroSerie.trim(),
      costoAdquisicion: values.costoAdquisicion,
      moneda: values.moneda.trim().toUpperCase(),
      fechaAdquisicion: values.fechaAdquisicion,
      finGarantia: values.finGarantia,
      categoriaId: values.categoriaId,
    };

    this.formError.set(null);
    this.isSubmitting.set(true);
    const saveRequest = this.asset
      ? this.assetService.updateAsset(this.asset.id, request)
      : this.assetService.addAsset(request);

    saveRequest
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.submitted.emit(request),
        error: error => this.formError.set(this.errorText(error, this.asset ? 'Could not update the asset.' : 'Could not create the asset.')),
      });
  }

  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return typeof message === 'string' && message.trim() ? message : error.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
  }
}
