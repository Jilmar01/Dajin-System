import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { Menubar } from '../menubar/menubar';
import { LayoutService } from '../../core/layout/layout.service';
import { ConfirmDialog } from '../../shared/confirm-dialog/confirm-dialog';

@Component({
  imports: [RouterOutlet, Menubar, ConfirmDialog],
  selector: 'app-main',
  styleUrl: './main.css',
  templateUrl: './main.html',
})
export class Main {
  protected readonly layout = inject(LayoutService);
}
