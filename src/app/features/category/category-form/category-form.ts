import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, inject, Input, OnChanges, OnInit, Output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { CategoryRequest, CategoryResponse } from '../category.model';
import { CategoryService } from '../category.service';
import { LEGAL_RATES } from '../../depreciation/depreciation.reference';
import { CODE_PREFIX, generateNextCode } from '../../../shared/code-generator';

@Component({
  selector: 'app-category-form',
  imports: [ReactiveFormsModule],
  templateUrl: './category-form.html',
  styleUrl: './category-form.css',
})
export class CategoryForm implements OnInit, OnChanges {
  private readonly categoryService = inject(CategoryService);

  @Input() category: CategoryResponse | null = null;
  @Input() errorMessage: string | null = null;

  @Output() submitted = new EventEmitter<CategoryRequest>();
  @Output() cancelled = new EventEmitter<void>();

  readonly isSubmitting = signal(false);
  readonly isGeneratingCode = signal(false);
  readonly formError = signal<string | null>(null);
  private existingCodes: string[] | null = null;
  readonly legalRates = LEGAL_RATES;

  readonly form = new FormGroup({
    codigo: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    nombre: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    descripcion: new FormControl('', { nonNullable: true }),
    vidaUtilAnios: new FormControl<number | null>(null, [Validators.required, Validators.min(1), Validators.max(50)]),
    tasaDepreciacionAnual: new FormControl<number | null>(null, [Validators.required, Validators.min(0.01), Validators.max(100)]),
    stockMinimo: new FormControl<number | null>(null, [Validators.required, Validators.min(0)]),
  });

  ngOnInit(): void {
    if (this.category) return;
    this.isGeneratingCode.set(true);
    this.categoryService.getCategories()
      .pipe(finalize(() => this.isGeneratingCode.set(false)))
      .subscribe({
        next: (categories) => {
          this.existingCodes = categories.map((category) => category.codigo);
          this.assignGeneratedCode();
        },
        error: () => {
          this.existingCodes = [];
          this.assignGeneratedCode();
        },
      });
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['category']) return;

    this.formError.set(null);

    if (this.category) {
      this.form.reset({
        codigo: this.category.codigo,
        nombre: this.category.nombre,
        descripcion: this.category.descripcion,
        vidaUtilAnios: this.category.vidaUtilAnios,
        tasaDepreciacionAnual: this.category.tasaDepreciacionAnual,
        stockMinimo: this.category.stockMinimo,
      });
      return;
    }

    this.form.reset({
      codigo: '',
      nombre: '',
      descripcion: '',
      vidaUtilAnios: null,
      tasaDepreciacionAnual: null,
      stockMinimo: null,
    });
    this.assignGeneratedCode();
  }

  /** Asigna el siguiente código de categoría disponible (solo al crear). */
  private assignGeneratedCode(): void {
    if (this.category || !this.existingCodes) return;
    this.form.controls.codigo.setValue(generateNextCode(CODE_PREFIX.category, this.existingCodes, 3));
  }

  /** Completa la vida útil y la tasa con el máximo legal del tipo de bien elegido. */
  applyLegalRate(event: Event): void {
    const rate = LEGAL_RATES.find(({ id }) => id === (event.target as HTMLSelectElement).value);
    if (rate) this.form.patchValue({ vidaUtilAnios: rate.vidaUtilAnios, tasaDepreciacionAnual: rate.tasa });
  }

  submit(): void {
    if (this.form.invalid || this.isGeneratingCode()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.vidaUtilAnios === null || values.tasaDepreciacionAnual === null || values.stockMinimo === null) return;

    const request: CategoryRequest = {
      codigo: values.codigo.trim(),
      nombre: values.nombre.trim(),
      descripcion: values.descripcion.trim(),
      vidaUtilAnios: values.vidaUtilAnios,
      tasaDepreciacionAnual: values.tasaDepreciacionAnual,
      stockMinimo: values.stockMinimo,
    };

    this.formError.set(null);
    this.isSubmitting.set(true);

    const saveRequest = this.category
      ? this.categoryService.updateCategory(this.category.id, request)
      : this.categoryService.addCategory(request);

    saveRequest
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.submitted.emit(request),
        error: (error: unknown) => this.formError.set(this.errorText(error)),
      });
  }

  private errorText(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const serverMessage = error.error?.message;
      return typeof serverMessage === 'string' && serverMessage.trim()
        ? serverMessage
        : error.message || this.defaultErrorMessage();
    }

    return error instanceof Error ? error.message : this.defaultErrorMessage();
  }

  private defaultErrorMessage(): string {
    return this.category ? 'No se pudo actualizar la categoría.' : 'No se pudo crear la categoría.';
  }
}
