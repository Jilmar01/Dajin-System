import { Routes } from '@angular/router';
import { EmployeeList } from './employee-list/employee-list';
import { RecordDetail } from '../../core/record-detail/record-detail';

export const EMPLOYEE_ROUTES: Routes = [
  {
    path: '',
    component: EmployeeList,
  },
  {
    path: ':id',
    component: RecordDetail,
    data: { detailResource: 'employees', detailTitle: 'Detalle del empleado' },
  },
];
