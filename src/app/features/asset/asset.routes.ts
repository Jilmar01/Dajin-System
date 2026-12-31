import { Routes } from "@angular/router";
import { AssetList } from "./asset-list/asset-list";
import { RecordDetail } from "../../core/record-detail/record-detail";
import { roleGuard } from "../../core/guards/role.guard";
import { Rol } from "../../models/rol";

export const ASSET_ROUTEa: Routes = [
    {
        path: '',
        component: AssetList,
        canActivate: [roleGuard],
        data: { roles: [Rol.ADMIN, Rol.GESTOR] }
    },
    {
        path: ':id',
        component: RecordDetail,
        data: { detailResource: 'assets', detailTitle: 'Detalle del activo' }
    }
]
