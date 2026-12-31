import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges } from '@angular/core';
import { AbstractControl, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, ValidatorFn, Validators } from '@angular/forms';
import { catchError, finalize, forkJoin, of } from 'rxjs';
import { CategoryResponse } from '../../category/category.model';
import { CategoryService } from '../../category/category.service';
import { AssetRequest, AssetResponse } from '../asset.model';
import { AssetService } from '../asset.service';
import { REFERENCE_PRODUCTS } from '../../depreciation/depreciation.reference';
import { CODE_PREFIX, generateNextCode } from '../../../shared/code-generator';

/** Monedas más comunes (código ISO 4217). El backend convierte el costo a USD. */
export const CURRENCIES = [
  { code: 'USD', name: 'Dólar estadounidense' },
  { code: 'EUR', name: 'Euro' },
  { code: 'COP', name: 'Peso colombiano' },
  { code: 'PEN', name: 'Sol peruano' },
  { code: 'MXN', name: 'Peso mexicano' },
  { code: 'CLP', name: 'Peso chileno' },
  { code: 'ARS', name: 'Peso argentino' },
  { code: 'BRL', name: 'Real brasileño' },
  { code: 'GBP', name: 'Libra esterlina' },
  { code: 'CAD', name: 'Dólar canadiense' },
  { code: 'CNY', name: 'Yuan chino' },
  { code: 'JPY', name: 'Yen japonés' },
] as const;

/** El fin de garantía, si se indica, debe ser posterior a la fecha de adquisición. */
const warrantyAfterAcquisition: ValidatorFn = (group: AbstractControl): ValidationErrors | null => {
  const acquisition = group.get('fechaAdquisicion')?.value as string;
  const warranty = group.get('finGarantia')?.value as string;
  return acquisition && warranty && warranty <= acquisition ? { warrantyBeforeAcquisition: true } : null;
};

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
  readonly isLoadingOptions = signal(true);
  readonly formError = signal<string | null>(null);
  readonly categories = signal<CategoryResponse[]>([]);
  private existingCodes: string[] | null = null;
  readonly currencies = CURRENCIES;
  readonly referenceProducts = REFERENCE_PRODUCTS;
  readonly today = new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 10);

  readonly form = new FormGroup({
    codigoInventario: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    marca: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    modelo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    numeroSerie: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    costoAdquisicion: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01)]),
    moneda: new FormControl('USD', { nonNullable: true, validators: [Validators.required] }),
    fechaAdquisicion: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    finGarantia: new FormControl('', { nonNullable: true }),
    categoriaId: new FormControl<number | null>(null, Validators.required),
  }, { validators: warrantyAfterAcquisition });

  /** Fecha mínima permitida para el fin de garantía (día siguiente a la adquisición). */
  minWarrantyDate(): string | null {
    const acquisition = this.form.controls.fechaAdquisicion.value;
    if (!acquisition) return null;
    const next = new Date(`${acquisition}T00:00:00`);
    next.setDate(next.getDate() + 1);
    return `${next.getFullYear()}-${String(next.getMonth() + 1).padStart(2, '0')}-${String(next.getDate()).padStart(2, '0')}`;
  }

  /** Si el activo tiene una moneda que no está en la lista, se agrega para no perderla al editar. */
  currencyOptions(): { code: string; name: string }[] {
    const current = this.form.controls.moneda.value;
    return current && !this.currencies.some((c) => c.code === current)
      ? [...this.currencies, { code: current, name: current }]
      : [...this.currencies];
  }

  ngOnInit(): void {
    forkJoin({
      categories: this.categoryService.getCategories().pipe(
        catchError((error) => {
          this.formError.set(this.errorText(error, 'No se pudieron cargar las categorías.'));
          return of([] as CategoryResponse[]);
        }),
      ),
      assets: this.assetService.getAssets().pipe(catchError(() => of([] as AssetResponse[]))),
    })
      .pipe(finalize(() => this.isLoadingOptions.set(false)))
      .subscribe(({ categories, assets }) => {
        this.categories.set(categories);
        this.existingCodes = assets.map((asset) => asset.codigoInventario);
        this.assignGeneratedCode();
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
    this.assignGeneratedCode();
  }

  /** Asigna el siguiente código de inventario disponible (solo al crear). */
  private assignGeneratedCode(): void {
    if (this.asset || !this.existingCodes) return;
    this.form.controls.codigoInventario.setValue(generateNextCode(CODE_PREFIX.asset, this.existingCodes));
  }

  /** Copia los datos del producto elegido. La categoría se completa solo si existe una con el mismo código. */
  applyReference(event: Event): void {
    const product = REFERENCE_PRODUCTS.find(({ id }) => id === (event.target as HTMLSelectElement).value);
    if (!product) return;
    const category = this.categories().find(({ codigo }) => codigo.toUpperCase() === product.categoria);
    this.form.patchValue({
      nombre: product.nombre, marca: product.marca, modelo: product.modelo,
      costoAdquisicion: product.precio, moneda: 'USD',
      ...(category ? { categoriaId: category.id } : {}),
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
        error: (error) => this.formError.set(
          this.errorText(error, this.asset ? 'No se pudo actualizar el activo.' : 'No se pudo crear el activo.'),
        ),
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
