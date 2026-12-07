import { Routes } from '@angular/router';
import { EmployeeList } from './employee-list/employee-list';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    component: EmployeeList,
  },
];
