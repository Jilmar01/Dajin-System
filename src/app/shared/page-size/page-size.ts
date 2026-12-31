import { Component, model } from '@angular/core';
import { FormsModule } from '@angular/forms';

export const DEFAULT_PAGE_SIZE = 10;

/** Selector de cuántas filas muestra una tabla por página. */
@Component({
  selector: 'app-page-size',
  imports: [FormsModule],
  template: `
    <label class="page-size">
      Filas por página
      <select [ngModel]="size()" (ngModelChange)="size.set($event)">
        @for (option of options; track option) {
          <option [ngValue]="option">{{ option }}</option>
        }
      </select>
    </label>
  `,
})
export class PageSize {
  readonly options = [DEFAULT_PAGE_SIZE, 15, 25];
  readonly size = model.required<number>();
}
