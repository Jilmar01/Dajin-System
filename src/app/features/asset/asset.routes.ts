import { Routes } from "@angular/router";
import { AssetList } from "./asset-list/asset-list";
import { RecordDetail } from "../../core/record-detail/record-detail";

export const ASSET_ROUTEa: Routes = [
    {
        path: '',
        component: AssetList
    },
    {
        path: ':id',
        component: RecordDetail,
        data: { detailResource: 'assets', detailTitle: 'Detalle del activo' }
    }
]
