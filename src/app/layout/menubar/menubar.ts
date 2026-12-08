import { Component, computed, ElementRef, HostListener, inject, OnInit, signal } from '@angular/core';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { Rol } from '../../models/rol';
import { UserService } from '../../features/user/user.service';
import { UserResponse } from '../../features/user/user.model';

interface NavigationItem {
  label: string;
  route: string;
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
  private readonly session = this.authService.userSession;

  readonly navigationItems: NavigationItem[] = [
    { label: 'Start', route: '/', roles: [Rol.ADMIN, Rol.GESTOR, Rol.EMPLEADO], exact: true },
    { label: 'My Assets', route: '/my-assets', roles: [Rol.EMPLEADO] },
    { label: 'Assignments', route: '/assignment', roles: [Rol.ADMIN, Rol.GESTOR, Rol.EMPLEADO] },
    { label: 'Assets', route: '/assets', roles: [Rol.ADMIN, Rol.GESTOR, Rol.EMPLEADO] },
    { label: 'Maintenances', route: '/maintenances', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Categories', route: '/categories', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Departments', route: '/departments', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Employees', route: '/employees', roles: [Rol.ADMIN, Rol.GESTOR] },
    { label: 'Users', route: '/users', roles: [Rol.ADMIN] },
  ];
  readonly visibleNavigation = computed(() =>
    this.navigationItems.filter((item) => this.authService.isRol(item.roles)),
  );

  menuOpen = false;
  readonly avatarColor = this.pickAvatarColor();
  readonly profile = signal<UserResponse | null>(null);

  ngOnInit(): void {
    this.userService.getProfile().subscribe({
      next: (profile) => this.profile.set(profile),
      error: () => this.profile.set(null),
    });
  }

  get userName(): string {
    return this.profile()?.username || this.session()?.username || 'User';
  }

  get userEmail(): string | null {
    const email = this.profile()?.email?.trim();
    return email || null;
  }

  get userRole(): string {
    switch (this.profile()?.rol ?? this.session()?.rol) {
      case Rol.ADMIN:
        return 'Administrator';
      case Rol.GESTOR:
        return 'Manager';
      case Rol.EMPLEADO:
        return 'Employee';
      default:
        return 'User';
    }
  }

  get userInitial(): string {
    return this.userName.trim().charAt(0).toUpperCase() || 'U';
  }

  toggleMenu(): void {
    this.menuOpen = !this.menuOpen;
  }

  logout(): void {
    this.authService.logout();
    this.menuOpen = false;
    void this.router.navigate(['/login']);
  }

  @HostListener('document:click', ['$event'])
  closeMenuWhenClickingOutside(event: MouseEvent): void {
    if (!this.elementRef.nativeElement.contains(event.target as Node)) {
      this.menuOpen = false;
    }
  }

  private pickAvatarColor(): string {
    //const colors = ['#6347f9', '#0f766e', '#c2410c', '#2563eb', '#be185d', '#4d7c0f'];
    const colors = ['#6347f9'];
    return colors[Math.floor(Math.random() * colors.length)];
  }
}
