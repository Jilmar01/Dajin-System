import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { finalize } from 'rxjs';
import { UserResponse, ProfileUpdateRequest } from '../user.model';
import { UserService } from '../user.service';
import { Rol } from '../../../models/rol';

@Component({
  selector: 'app-profile-page',
  imports: [ReactiveFormsModule],
  templateUrl: './profile-page.html',
  styleUrl: './profile-page.css',
})
export class ProfilePage implements OnInit {
  private readonly userService = inject(UserService);

  readonly profile = signal<UserResponse | null>(null);
  readonly isLoading = signal(true);
  readonly isSaving = signal(false);
  readonly error = signal<string | null>(null);
  readonly success = signal<string | null>(null);
  readonly isEditing = signal(false);

  readonly form = new FormGroup({
    username: new FormControl('', { nonNullable: true, validators: [Validators.required] }),
    email: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.email] }),
    password: new FormControl('', { nonNullable: true }),
    confirmPassword: new FormControl('', { nonNullable: true }),
  });

  ngOnInit(): void {
    this.userService.getProfile().pipe(finalize(() => this.isLoading.set(false))).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.form.patchValue({ username: profile.username, email: profile.email, password: '', confirmPassword: '' });
      },
      error: (err: Error) => this.error.set(err.message || 'Could not load your profile.'),
    });
  }

  save(): void {
    if (this.form.invalid || this.isSaving() || !this.profile() || !this.passwordsMatch()) {
      this.form.markAllAsTouched();
      return;
    }

    const values = this.form.getRawValue();
    const request: ProfileUpdateRequest = {
      username: values.username.trim(),
      email: values.email.trim(),
      ...(values.password ? { password: values.password } : {}),
    };

    this.error.set(null);
    this.success.set(null);
    this.isSaving.set(true);
    this.userService.updateProfile(request).pipe(finalize(() => this.isSaving.set(false))).subscribe({
      next: (profile) => {
        this.profile.set(profile);
        this.form.patchValue({ username: profile.username, email: profile.email, password: '', confirmPassword: '' });
        this.success.set('Profile updated successfully.');
        this.isEditing.set(false);
      },
      error: (err: Error) => this.error.set(err.message || 'Could not update your profile.'),
    });
  }

  edit(): void {
    this.success.set(null);
    this.error.set(null);
    this.isEditing.set(true);
  }

  cancelEdit(): void {
    const profile = this.profile();
    if (profile) {
      this.form.reset({ username: profile.username, email: profile.email, password: '', confirmPassword: '' });
    }
    this.error.set(null);
    this.isEditing.set(false);
  }

  passwordsMatch(): boolean {
    const { password, confirmPassword } = this.form.getRawValue();
    return (!password && !confirmPassword) || (!!password && password === confirmPassword);
  }

  roleLabel(role: Rol): string {
    switch (role) {
      case Rol.ADMIN: return 'Administrator';
      case Rol.GESTOR: return 'Manager';
      case Rol.EMPLEADO: return 'Employee';
      default: return String(role);
    }
  }
}
