import { Component, computed, DestroyRef, ElementRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { filter } from 'rxjs';
import { AuthService } from '../../core/auth/auth.service';
import { LayoutService } from '../../core/layout/layout.service';
import { Rol } from '../../models/rol';
import { UserService } from '../../features/user/user.service';
import { UserResponse } from '../../features/user/user.model';
import { roleLabel } from '../../shared/labels';

type NavigationIcon =
  | 'home' | 'assignment' | 'asset' | 'category' | 'department'
  | 'employee' | 'user' | 'maintenance' | 'report' | 'depreciation';

interface NavigationItem {
  label: string;
  route: string;
  icon: NavigationIcon;
  roles: Rol[];
  exact?: boolean;
}

@Component({
  imports: [RouterLink, RouterLinkActive],
  selector: 'app-menubar',
  styleUrl: './menubar.css',
  templateUrl: './menubar.html',
})
export class Menubar implements OnInit {
  private readonly authService = inject(AuthService);
  private readonly userService = inject(UserService);
  private readonly router = inject(Router);
  private readonly elementRef = inject(ElementRef<HTMLElement>);
  private readonly destroyRef = inject(DestroyRef);
  private readonly session = this.authService.userSession;
  protected readonly layout = inject(LayoutService);

  readonly navigationItems: NavigationItem[] = [
    { label: 'Inicio', route: '/', icon: 'home', roles: [Rol.ADMIN, Rol.GESTOR, Rol.EMPLEADO], exact: true },
    { label: 'Mis activos', route: '/my-assets', icon: 'asset', roles: [Rol.EMPLEADO] },
    { label: 'Mis reportes', route: '/my-reports', icon: 'report', roles: [Rol.EMPLEADO] },
    { label: 'Asignaciones', route: '/assignment', icon: 'assignment', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Activos', route: '/assets', icon: 'asset', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Depreciación', route: '/depreciation', icon: 'depreciation', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Mantenimientos', route: '/maintenances', icon: 'maintenance', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Categorías', route: '/categories', icon: 'category', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Departamentos', route: '/departments', icon: 'department', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Empleados', route: '/employees', icon: 'employee', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Usuarios', route: '/users', icon: 'user', roles: [Rol.ADMIN] },
  ];
  readonly visibleNavigation = computed(() =>
    this.navigationItems.filter((item) => this.authService.isRol(item.roles)),
  );

  readonly menuOpen = signal(false);
  readonly profile = signal<UserResponse | null>(null);

  ngOnInit(): void {
    this.loadProfile();
    this.router.events
      .pipe(
        filter((event): event is NavigationEnd => event instanceof NavigationEnd),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe(() => {
        this.layout.closeOnMobile();
        this.loadProfile();
      });
  }

  private loadProfile(): void {
    this.userService.getProfile().subscribe({
      next: (profile) => this.profile.set(profile),
      error: () => this.profile.set(null),
    });
  }

  get userName(): string {
    return this.profile()?.username || this.session()?.username || 'Usuario';
  }

  get userEmail(): string | null {
    return this.profile()?.email?.trim() || null;
  }

  get userRole(): string {
    return roleLabel(this.profile()?.rol ?? this.session()?.rol);
  }

  get userInitial(): string {
    return this.userName.trim().charAt(0).toUpperCase() || 'U';
  }

  toggleMenu(): void {
    this.menuOpen.update((open) => !open);
  }

  logout(): void {
    this.authService.logout();
    this.menuOpen.set(false);
    void this.router.navigate(['/login']);
  }

  openProfile(): void {
    this.menuOpen.set(false);
    void this.router.navigate(['/profile']);
  }

  @HostListener('document:click', ['$event'])
  closeMenuWhenClickingOutside(event: MouseEvent): void {
    const userMenu = this.elementRef.nativeElement.querySelector('.user-menu');
    if (userMenu && !userMenu.contains(event.target as Node)) this.menuOpen.set(false);
  }

  @HostListener('document:keydown.escape')
  closeOnEscape(): void {
    this.menuOpen.set(false);
    this.layout.closeOnMobile();
  }
}
