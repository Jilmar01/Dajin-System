import {
  AfterViewInit,
  Component,
  ElementRef,
  HostListener,
  input,
  OnDestroy,
  output,
  viewChild,
} from '@angular/core';

let openModals = 0;

/**
 * Ventana modal reutilizable.
 * Gestiona el fondo, el botón de cierre, la tecla Escape, el bloqueo del scroll
 * de la página y el foco inicial. El contenido se proyecta con <ng-content>.
 */
@Component({
  selector: 'app-modal',
  templateUrl: './modal.html',
  styleUrl: './modal.css',
})
export class Modal implements AfterViewInit, OnDestroy {
  readonly size = input<'sm' | 'md' | 'lg'>('md');
  readonly labelledBy = input<string | null>(null);
  readonly closeDisabled = input(false);
  readonly closeOnBackdrop = input(true);
  readonly closeLabel = input('Cerrar ventana');
  readonly closed = output<void>();

  private readonly panel = viewChild.required<ElementRef<HTMLElement>>('panel');
  private previouslyFocused: HTMLElement | null = null;

  constructor() {
    openModals++;
    document.body.classList.add('modal-open');
  }

  ngAfterViewInit(): void {
    this.previouslyFocused = document.activeElement as HTMLElement | null;
    queueMicrotask(() => {
      const panel = this.panel().nativeElement;
      const target = panel.querySelector<HTMLElement>(
        'input:not([readonly]):not([disabled]), select:not([disabled]), textarea:not([disabled])',
      );
      (target ?? panel).focus({ preventScroll: true });
    });
  }

  ngOnDestroy(): void {
    openModals = Math.max(0, openModals - 1);
    if (openModals === 0) document.body.classList.remove('modal-open');
    this.previouslyFocused?.focus?.({ preventScroll: true });
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.requestClose();
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget && this.closeOnBackdrop()) this.requestClose();
  }

  requestClose(): void {
    if (!this.closeDisabled()) this.closed.emit();
  }
}
