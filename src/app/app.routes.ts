import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { guestGuard } from './core/guards/guest.guard';
import { Main } from './layout/main/main';
import { roleGuard } from './core/guards/role.guard';
import { Welcome } from './features/welcome/welcome';
import { Rol } from './models/rol';
import { ProfilePage } from './features/user/profile-page/profile-page';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadChildren: () => import('./features/auth/auth.routes').then((route) => route.AUTH_ROUTES),
  },
  {
    path: '',
    component: Main,
    canActivate: [authGuard],
    children: [
      {
        path: '',
        component: Welcome,
      },
      {
        path: 'profile',
        component: ProfilePage,
      },
      {
        path: 'users',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN] },
        loadChildren: () => import('./features/user/user.routes').then((r) => r.USER_ROUTES),
      },
      {
        path: 'employees',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] },
        loadChildren: () =>
          import('./features/employee/employee.routes').then((r) => r.EMPLOYEE_ROUTES),
      },
      {
        path: 'categories',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] },
        loadChildren: () =>
          import('./features/category/category.routes').then((r) => r.CATEGORY_ROUTES),
      },
      {
        path: 'departments',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] },
        loadChildren: () =>
          import('./features/department/department.routes').then((r) => r.DEPARTMENT_ROUTE),
      },
      {
        path: 'assets',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR, Rol.EMPLEADO] },
        loadChildren: () => import('./features/asset/asset.routes').then((r) => r.ASSET_ROUTEa),
      },

      {
        path: 'depreciation',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] },
        loadComponent: () => import('./features/depreciation/depreciation').then((m) => m.DepreciationPage),
      },
      {
        path: 'assignment',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] },
        loadChildren: () =>
          import('./features/assignment/assignment.routes').then((r) => r.ASSIGNMENT_ROUTES),
      },
      {
        path: 'my-assets',
        canActivate: [roleGuard],
        data: { roles: [Rol.EMPLEADO] },
        loadComponent: () => import('./features/my-assets/my-assets').then((m) => m.MyAssets),
      },
      {
        path: 'my-reports',
        canActivate: [roleGuard],
        data: { roles: [Rol.EMPLEADO] },
        children: [
          {
            path: '',
            loadComponent: () => import('./features/my-reports/my-reports').then((m) => m.MyReports),
          },
          {
            path: ':id',
            loadComponent: () => import('./core/record-detail/record-detail').then((m) => m.RecordDetail),
            data: { detailResource: 'maintenances', detailTitle: 'Detalle del reporte' },
          },
        ],
      },
      {
        path: 'maintenances',
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] },
        children: [
          {
            path: '',
            loadComponent: () =>
              import('./features/maintenance/maintenance').then((m) => m.Maintenance),
          },
          {
            path: ':id',
            loadComponent: () => import('./core/record-detail/record-detail').then((m) => m.RecordDetail),
            data: { detailResource: 'maintenances', detailTitle: 'Detalle del mantenimiento' },
          },
        ],
      },
    ],
  },
  {
    path: '**',
    redirectTo: '',
  },
];
