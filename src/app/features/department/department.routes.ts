import {  Routes } from "@angular/router";
import { DepartmentList } from "./department-list/department-list";
import { RecordDetail } from "../../core/record-detail/record-detail";

export const DEPARTMENT_ROUTE: Routes = [
    {
        path: '',
        component: DepartmentList
    },
    {
        path: ':id',
        component: RecordDetail,
        data: { detailResource: 'departments', detailTitle: 'Detalle del departamento' }
    }
]
