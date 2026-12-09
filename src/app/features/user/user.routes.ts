import { Routes } from "@angular/router";
import { UserList } from "./user-list/user-list";
import { RecordDetail } from "../../core/record-detail/record-detail";

export const USER_ROUTES: Routes = [
    {
        path: '', component: UserList
    },
    {
        path: ':id', component: RecordDetail,
        data: { detailResource: 'users', detailTitle: 'Detalle del usuario' }
    }
]
