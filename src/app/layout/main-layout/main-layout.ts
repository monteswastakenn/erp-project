import { Component, computed } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarComponent } from '../../components/sidebar/sidebar';
import { MenubarModule } from 'primeng/menubar';
import { AvatarModule } from 'primeng/avatar';
import { BreadcrumbModule } from 'primeng/breadcrumb';
import { ButtonModule } from 'primeng/button';
import { CommonModule } from '@angular/common';
import { PermissionService } from '../../services/permission.service';
import { DividerModule } from 'primeng/divider';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [
    CommonModule,
    RouterOutlet,
    SidebarComponent,
    MenubarModule,
    AvatarModule,
    BreadcrumbModule,
    ButtonModule,
    DividerModule
  ],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css'
})
export class MainLayoutComponent {
  sidebarCollapsed = false;
  currentUser = computed(() => this.ps.currentUser());

  constructor(private ps: PermissionService) { }

  logout() {
    this.ps.logout();
  }
}
