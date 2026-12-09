import { Routes } from "@angular/router";
import { CategoryList } from "./category-list/category-list";
import { RecordDetail } from "../../core/record-detail/record-detail";

export const CATEGORY_ROUTES: Routes = [
    {
        path: '', component: CategoryList
    },
    {
        path: ':id', component: RecordDetail,
        data: { detailResource: 'categories', detailTitle: 'Detalle de la categoría' }
    }
]
