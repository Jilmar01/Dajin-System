import { Injectable, signal } from '@angular/core';

const STORAGE_KEY = 'sidebar-abierto';
const MOBILE_QUERY = '(max-width: 900px)';

/**
 * Estado compartido del menú lateral (hamburguesa).
 * - Escritorio: el menú se expande (iconos + texto) o se contrae (solo iconos)
 *   y el contenido se ajusta al espacio disponible.
 * - Móvil: el menú es un panel deslizable que se superpone al contenido.
 */
@Injectable({ providedIn: 'root' })
export class LayoutService {
  private readonly mediaQuery =
    typeof window !== 'undefined' && window.matchMedia ? window.matchMedia(MOBILE_QUERY) : null;

  readonly isMobile = signal(this.mediaQuery?.matches ?? false);
  readonly sidebarOpen = signal(this.initialState());

  constructor() {
    this.mediaQuery?.addEventListener('change', (event) => {
      this.isMobile.set(event.matches);
      // En móvil el panel siempre inicia cerrado; en escritorio se recupera la preferencia.
      this.sidebarOpen.set(event.matches ? false : this.storedPreference());
    });
  }

  toggleSidebar(): void {
    this.setSidebar(!this.sidebarOpen());
  }

  closeSidebar(): void {
    this.setSidebar(false);
  }

  /** Cierra el panel solo en móvil (por ejemplo, al navegar). */
  closeOnMobile(): void {
    if (this.isMobile()) this.sidebarOpen.set(false);
  }

  private setSidebar(open: boolean): void {
    this.sidebarOpen.set(open);
    if (!this.isMobile()) localStorage.setItem(STORAGE_KEY, String(open));
  }

  private initialState(): boolean {
    if (this.mediaQuery?.matches) return false;
    return this.storedPreference();
  }

  private storedPreference(): boolean {
    return localStorage.getItem(STORAGE_KEY) !== 'false';
  }
}
