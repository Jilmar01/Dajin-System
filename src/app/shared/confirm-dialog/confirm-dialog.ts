import { Component, inject } from '@angular/core';
import { Modal } from '../modal/modal';
import { ConfirmService } from './confirm.service';

@Component({
  selector: 'app-confirm-dialog',
  imports: [Modal],
  template: `
    @if (confirm.request(); as req) {
      <app-modal size="sm" labelledBy="confirm-dialog-title" (closed)="confirm.answer(false)">
        <div class="confirm-content">
          <span class="confirm-icon" [class.confirm-icon-danger]="(req.tone ?? 'danger') === 'danger'" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none">
              <path d="M12 9v4m0 4h.01M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0Z"
                stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" />
            </svg>
          </span>
          <h2 id="confirm-dialog-title">{{ req.title }}</h2>
          <p>{{ req.message }}</p>
        </div>
        <footer class="form-actions">
          <button class="button button-secondary" type="button" (click)="confirm.answer(false)">
            {{ req.cancelText ?? 'Cancelar' }}
          </button>
          <button
            class="button"
            [class.button-danger]="(req.tone ?? 'danger') === 'danger'"
            [class.button-primary]="req.tone === 'primary'"
            type="button"
            (click)="confirm.answer(true)"
          >
            {{ req.confirmText ?? 'Confirmar' }}
          </button>
        </footer>
      </app-modal>
    }
  `,
  styles: `
    .confirm-content {
      display: grid;
      justify-items: center;
      gap: 8px;
      padding: 6px 4px 4px;
      text-align: center;
    }
    .confirm-icon {
      display: grid;
      width: 52px;
      height: 52px;
      margin-bottom: 4px;
      place-items: center;
      border-radius: 50%;
      background: var(--color-primary-light);
      color: var(--color-accent);
    }
    .confirm-icon svg { width: 26px; height: 26px; }
    .confirm-icon-danger { background: var(--color-danger-soft); color: var(--color-danger-text); }
    h2 { margin: 0; color: var(--color-text); font-size: 18px; letter-spacing: -.02em; }
    p { margin: 0; color: var(--color-text-secondary); font-size: 14px; }
  `,
})
export class ConfirmDialog {
  protected readonly confirm = inject(ConfirmService);
}
