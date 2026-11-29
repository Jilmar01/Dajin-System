import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize, forkJoin } from 'rxjs';
import { AssetResponse } from '../../asset/asset.model';
import { AssetService } from '../../asset/asset.service';
import { AssetStatus } from '../../asset/asset.status';
import { UserResponse } from '../../user/user.model';
import { UserService } from '../../user/user.service';
import { AssignmentRequest } from '../assignment.model';
import { AssignmentService } from '../assignment.service';

@Component({
  selector: 'app-assignment-form',
  imports: [ReactiveFormsModule],
  templateUrl: './assignment-form.html',
  styleUrl: './assignment-form.css',
})
export class AssignmentForm implements OnInit {
  private readonly assignmentService = inject(AssignmentService);
  private readonly assetService = inject(AssetService);
  private readonly userService = inject(UserService);

  @Output() submitted = new EventEmitter<AssignmentRequest>();
  @Output() cancelled = new EventEmitter<void>();

  readonly isSubmitting = signal(false);
  readonly isLoadingOptions = signal(true);
  readonly formError = signal<string | null>(null);
  readonly availableAssets = signal<AssetResponse[]>([]);
  readonly users = signal<UserResponse[]>([]);

  readonly form = new FormGroup({
    activoId: new FormControl<number | null>(null, Validators.required),
    usuarioId: new FormControl<number | null>(null, Validators.required),
    fechaAsignacion: new FormControl(this.todayIsoDate(), { nonNullable: true }),
    observaciones: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    forkJoin({
      assets: this.assetService.getAssets(),
      users: this.userService.getUsers(),
    })
      .pipe(finalize(() => this.isLoadingOptions.set(false)))
      .subscribe({
        next: (options) => {
          // Regla de negocio: solo se pueden asignar activos en estado DISPONIBLE
          this.availableAssets.set(
            options.assets.filter((asset) => asset.estado === AssetStatus.AVAILABLE),
          );
          this.users.set(options.users);
        },
        error: (error) =>
          this.formError.set(this.errorText(error, 'Could not load available assets and users.')),
      });
  }

  submit(): void {
    if (this.form.invalid || this.isLoadingOptions()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    if (values.activoId === null || values.usuarioId === null) {
      return;
    }

    const request: AssignmentRequest = {
      activoId: Number(values.activoId),
      usuarioId: Number(values.usuarioId),
      ...(values.fechaAsignacion ? { fechaAsignacion: values.fechaAsignacion } : {}),
      ...(values.observaciones.trim() ? { observaciones: values.observaciones.trim() } : {}),
    };

    this.formError.set(null);
    this.isSubmitting.set(true);

    this.assignmentService
      .createAssignment(request)
      .pipe(finalize(() => this.isSubmitting.set(false)))
      .subscribe({
        next: () => this.submitted.emit(request),
        error: (error) =>
          this.formError.set(this.errorText(error, 'Could not create the assignment.')),
      });
  }

  private todayIsoDate(): string {
    return new Date().toISOString().split('T')[0];
  }

  private errorText(error: unknown, fallback: string): string {
    if (error instanceof HttpErrorResponse) {
      const message = error.error?.message;
      return typeof message === 'string' && message.trim() ? message : error.message || fallback;
    }
    return error instanceof Error ? error.message : fallback;
  }
}
