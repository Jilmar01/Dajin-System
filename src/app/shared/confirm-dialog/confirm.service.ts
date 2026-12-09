import { Injectable, signal } from '@angular/core';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'danger' | 'primary';
}

interface ConfirmRequest extends ConfirmOptions {
  resolve: (accepted: boolean) => void;
}

/** Reemplaza window.confirm por un diálogo propio del sistema. */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  readonly request = signal<ConfirmRequest | null>(null);

  ask(options: ConfirmOptions): Promise<boolean> {
    this.request()?.resolve(false);
    return new Promise<boolean>((resolve) => this.request.set({ ...options, resolve }));
  }

  answer(accepted: boolean): void {
    const current = this.request();
    if (!current) return;
    this.request.set(null);
    current.resolve(accepted);
  }
}
