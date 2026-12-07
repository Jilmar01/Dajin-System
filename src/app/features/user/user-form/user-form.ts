import { HttpErrorResponse } from '@angular/common/http';
import { Component, EventEmitter, inject, Input, OnChanges, Output, signal, SimpleChanges } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { Rol } from '../../../models/rol';
import { UserRequest, UserResponse } from '../user.model';
import { UserService } from '../user.service';

@Component({
  selector: 'app-user-form',
  imports: [ReactiveFormsModule],
  templateUrl: './user-form.html',
  styleUrl: './user-form.css',
})
export class UserForm implements OnChanges {
  private readonly userService = inject(UserService);

  @Output() submitted = new EventEmitter<UserRequest>();
  @Output() cancelled = new EventEmitter<void>();
  @Input() user: UserResponse | null = null;

  readonly isSubmitting = signal(false);
  readonly formError = signal<string | null>(null);
  readonly roles = Object.values(Rol);

  readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    rol: new FormControl<Rol>(Rol.EMPLEADO, { nonNullable: true, validators: [Validators.required] }),
  });

  ngOnChanges(changes: SimpleChanges): void {
    if (!changes['user']) return;

    this.form.controls.password.setValidators(this.user ? [] : [Validators.required]);
    this.form.controls.password.updateValueAndValidity();
    this.formError.set(null);
    this.form.reset({
      username: this.user?.username ?? '',
      email: this.user?.email ?? '',
      password: '',
      rol: this.user?.rol ?? Rol.EMPLEADO,
    });
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const password = values.password;
    const request: UserRequest = {
      username: values.username.trim(),
      email: values.email.trim(),
      rol: values.rol,
      ...(password ? { password } : {}),
    };

    this.formError.set(null);
    this.isSubmitting.set(true);

    const saveRequest = this.user
      ? this.userService.updateUser(this.user.id, request)
      : this.userService.addUser(request);

    saveRequest
      .pipe(
        finalize(() => this.isSubmitting.set(false))
      )
      .subscribe({
        next: () => this.submitted.emit(request),
        error: (error: Error) => {
          this.formError.set(error.message || (this.user ? 'Could not update the user.' : 'Could not create the user.'));
        }
      });
  }
}
