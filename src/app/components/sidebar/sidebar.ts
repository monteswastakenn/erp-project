import { Component, computed, Input, Output, EventEmitter, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { ButtonModule } from 'primeng/button';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { RippleModule } from 'primeng/ripple';
import { PanelModule } from 'primeng/panel';
import { PermissionService } from '../../services/permission.service';
import { HasPermissionDirective } from '../../directives/has-permission.directive';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [
    CommonModule,
    RouterLink,
    RouterLinkActive,
    ButtonModule,
    TooltipModule,
    DividerModule,
    BadgeModule,
    AvatarModule,
    RippleModule,
    PanelModule,
    HasPermissionDirective
  ],
  template: `
<aside class="sidebar h-screen flex flex-column shadow-2" [class.collapsed]="collapsed">
  <!-- Logo Section -->
  <div class="sidebar-header flex align-items-center justify-content-center py-4">
    <div class="logo-container flex align-items-center gap-2" [class.px-3]="!collapsed">
       <i class="pi pi-box text-primary text-2xl"></i>
       <span class="text-xl font-bold text-900" *ngIf="!collapsed">Nexus<span class="text-primary">.</span></span>
    </div>
  </div>

  <p-divider styleClass="mx-3 my-0" />

  <!-- Navigation Content -->
  <div class="sidebar-content flex-1 overflow-y-auto py-3 px-2">
    <!-- Group Navigation -->
    @if (currentGroup()) {
      <div class="group-info mb-4" *ngIf="!collapsed">
        <div class="flex align-items-center gap-3 px-3 py-2 border-round bg-primary-reverse border-1 border-primary-100">
          <div class="w-2rem h-2rem border-round flex align-items-center justify-content-center" 
               [style.backgroundColor]="currentGroup()!.color + '22'"
               [style.color]="currentGroup()!.color">
            <i class="pi pi-users font-bold"></i>
          </div>
          <div class="flex flex-column overflow-hidden">
            <span class="text-sm font-semibold text-900 white-space-nowrap overflow-hidden text-overflow-ellipsis">
              {{ currentGroup()!.nombre }}
            </span>
            <span class="text-xs text-600 uppercase tracking-wider font-medium">
              {{ currentGroup()!.llmModel }}
            </span>
          </div>
        </div>
      </div>
      
      <div class="nav-section mb-3">
        <span class="section-label px-3 text-xs font-bold text-500 uppercase tracking-wider mb-2 block" *ngIf="!collapsed">
          Proyecto
        </span>
        
        <div class="flex flex-column gap-1">
          <a [routerLink]="['/home/group', currentGroup()!.id]" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}"
             class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer"
             [pTooltip]="collapsed ? 'Dashboard' : ''" tooltipPosition="right">
            <i class="pi pi-chart-bar text-xl"></i>
            <span class="font-medium" *ngIf="!collapsed">Dashboard</span>
            <span pRipple></span>
          </a>

          <a [routerLink]="['/home/group', currentGroup()!.id, 'kanban']" routerLinkActive="active"
             class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer"
             [pTooltip]="collapsed ? 'Kanban' : ''" tooltipPosition="right">
            <i class="pi pi-th-large text-xl"></i>
            <span class="font-medium" *ngIf="!collapsed">Board</span>
            <span pRipple></span>
          </a>

          <a [routerLink]="['/home/group', currentGroup()!.id, 'list']" routerLinkActive="active"
             class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer"
             [pTooltip]="collapsed ? 'Lista' : ''" tooltipPosition="right">
            <i class="pi pi-list text-xl"></i>
            <span class="font-medium" *ngIf="!collapsed">Tickets</span>
            <span pRipple></span>
          </a>

          <a *hasPermission="['group:edit','group:delete','group:add_member']"
             [routerLink]="['/home/group', currentGroup()!.id, 'manage']" routerLinkActive="active"
             class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer"
             [pTooltip]="collapsed ? 'Ajustes' : ''" tooltipPosition="right">
            <i class="pi pi-cog text-xl"></i>
            <span class="font-medium" *ngIf="!collapsed">Configuración</span>
            <span pRipple></span>
          </a>
        </div>
      </div>
      <p-divider styleClass="mx-3 my-3" />
    }

    <!-- General Navigation -->
    <div class="nav-section mb-3">
      <span class="section-label px-3 text-xs font-bold text-500 uppercase tracking-wider mb-2 block" *ngIf="!collapsed">
        General
      </span>
      <div class="flex flex-column gap-1">
        <a routerLink="/home" routerLinkActive="active" [routerLinkActiveOptions]="{exact:true}"
           class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer"
           [pTooltip]="collapsed ? 'Mis Grupos' : ''" tooltipPosition="right">
          <i class="pi pi-home text-xl"></i>
          <span class="font-medium" *ngIf="!collapsed">Mis Proyectos</span>
          <span pRipple></span>
        </a>
        
        <a routerLink="/home/profile" routerLinkActive="active"
           class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer"
           [pTooltip]="collapsed ? 'Mi Perfil' : ''" tooltipPosition="right">
          <i class="pi pi-user text-xl"></i>
          <span class="font-medium" *ngIf="!collapsed">Mi Perfil</span>
          <span pRipple></span>
        </a>

        <a *hasPermission="'user:manage_permissions'"
           routerLink="/home/admin/users" routerLinkActive="active"
           class="nav-item p-ripple flex align-items-center gap-3 px-3 py-2 border-round transition-colors transition-duration-150 no-underline cursor-pointer text-orange-600"
           [pTooltip]="collapsed ? 'Admin' : ''" tooltipPosition="right">
          <i class="pi pi-shield text-xl"></i>
          <span class="font-medium" *ngIf="!collapsed">Administración</span>
          <span pRipple></span>
        </a>
      </div>
    </div>
  </div>

  <!-- Footer Info -->
  <div class="sidebar-footer p-3">
    <div class="user-card flex align-items-center gap-3 p-2 border-round bg-surface-50 border-1 border-surface-200" *ngIf="!collapsed">
      <p-avatar [label]="currentUser()?.nombreCompleto?.charAt(0) ?? '?'" shape="circle" size="normal"
                class="bg-primary text-white" />
      <div class="flex flex-column overflow-hidden">
        <span class="text-sm font-bold text-900 truncate">{{ currentUser()?.nombreCompleto }}</span>
        <span class="text-xs text-500">{{ currentUser()?.permissions?.length }} permisos</span>
      </div>
    </div>
    
    <div class="flex align-items-center mt-3" [class.justify-content-center]="collapsed">
       <p-button icon="pi pi-sign-out" [text]="true" severity="danger" 
                 (onClick)="cerrarSesion()" [pTooltip]="collapsed ? 'Cerrar sesión' : 'Salir'"
                 [label]="!collapsed ? 'Cerrar sesión' : ''" size="small"
                 class="w-full" />
    </div>
  </div>

  <!-- Collapse Toggle -->
  <div class="toggle-container absolute right-0 top-0 h-full flex align-items-center" style="transform: translateX(50%)">
     <button class="toggle-btn w-2rem h-2rem border-round-circle flex align-items-center justify-content-center bg-card shadow-1 border-1 border-surface-200 cursor-pointer" 
             (click)="toggle()">
       <i [class]="collapsed ? 'pi pi-chevron-right' : 'pi pi-chevron-left'"></i>
     </button>
  </div>
</aside>
  `,
  styleUrl: './sidebar.css'
})
export class SidebarComponent {
  @Input() collapsed = false;
  @Output() collapsedChange = new EventEmitter<boolean>();

  currentUser = computed(() => this.ps.currentUser());
  currentGroup = computed(() => this.ps.currentGroup());

  constructor(private router: Router, private ps: PermissionService) { }

  @HostListener('window:keydown', ['$event'])
  onKeyDown(event: KeyboardEvent) {
    if (!event.ctrlKey) return;
    if (event.key === '1') { event.preventDefault(); this.router.navigate(['/home']); }
    if (event.key === '2') { event.preventDefault(); this.router.navigate(['/home/profile']); }
  }

  toggle() { this.collapsed = !this.collapsed; this.collapsedChange.emit(this.collapsed); }
  cerrarSesion() { this.ps.logout(); this.router.navigate(['/login']); }
}
