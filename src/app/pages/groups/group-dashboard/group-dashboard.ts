import { Component, computed, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';

import { TableModule } from 'primeng/table';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { DividerModule } from 'primeng/divider';
import { PermissionService, Ticket, TicketStatus } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

const STATUS_LABELS: Record<TicketStatus, string> = {
  pendiente: 'Pendiente', en_progreso: 'En Progreso', revision: 'Revisión', hecho: 'Hecho', bloqueado: 'Bloqueado'
};
const STATUS_COLORS: Record<TicketStatus, string> = {
  pendiente: '#f59e0b', en_progreso: '#3b82f6', revision: '#8b5cf6', hecho: '#22c55e', bloqueado: '#ef4444'
};

@Component({
  selector: 'app-group-dashboard',
  standalone: true,
  imports: [
    CommonModule, ButtonModule, CardModule, TagModule, BadgeModule,
    TableModule, AvatarModule, TooltipModule,
    DividerModule,
    HasPermissionDirective
  ],
  template: `
<div class="p-4 md:p-5" *ngIf="group()">
  <!-- Header Section -->
  <div class="flex flex-column md:flex-row md:align-items-center justify-content-between mb-5 gap-3">
    <div class="flex align-items-center gap-3">
      <div class="w-4rem h-4rem border-round-xl flex align-items-center justify-content-center text-white text-2xl font-bold shadow-2"
           [style.backgroundColor]="group()!.color">
        {{ group()!.nombre.charAt(0) }}
      </div>
      <div>
        <h2 class="text-3xl font-bold text-900 m-0">{{ group()!.nombre }}</h2>
        <div class="flex align-items-center gap-2 mt-1">
          <p-tag [value]="group()!.llmModel" severity="info" [rounded]="true" icon="pi pi-microchip" />
          <span class="text-sm text-500">Creado el {{ group()!.createdAt | date:'mediumDate' }}</span>
        </div>
      </div>
    </div>
    
    <div class="flex align-items-center gap-2">
      <p-button label="Kanban" icon="pi pi-th-large" [text]="true" (onClick)="irKanban()" />
      <p-button label="Lista" icon="pi pi-list" [text]="true" (onClick)="irLista()" />
      <p-divider layout="vertical" class="hidden md:block" />
      <p-button *hasPermission="'ticket:create'" label="Nuevo Ticket" icon="pi pi-plus" (onClick)="irCrearTicket()" severity="primary" raised />
      <p-button *hasPermission="['group:edit','group:delete','group:add_member']" 
                icon="pi pi-cog" [text]="true" severity="secondary" (onClick)="irManage()" pTooltip="Ajustes" />
    </div>
  </div>

  <!-- Stats Grid -->
  <div class="grid mb-5">
    @for (s of statusStats(); track s.status) {
      <div class="col-12 sm:col-6 lg:col-2">
        <div class="p-3 border-round-xl bg-card shadow-1 border-1 border-surface-200 h-full flex flex-column justify-content-between transition-transform transition-duration-200 hover:scale-105">
           <div class="flex justify-content-between align-items-start mb-3">
              <span class="text-500 font-medium text-sm">{{ s.label }}</span>
              <div class="w-2rem h-2rem border-round-md flex align-items-center justify-content-center" 
                   [style.backgroundColor]="s.color + '22'" [style.color]="s.color">
                 <i class="pi pi-tag text-xs"></i>
              </div>
           </div>
           <div>
              <span class="text-900 font-bold text-2xl">{{ s.count }}</span>
              <div class="mt-2 w-full bg-gray-100 border-round overflow-hidden" style="height: 4px">
                 <div class="h-full border-round transition-all transition-duration-500" [style.backgroundColor]="s.color" [style.width.%]="s.pct"></div>
              </div>
           </div>
        </div>
      </div>
    }
    <div class="col-12 sm:col-6 lg:col-2">
       <div class="p-3 border-round-xl bg-primary text-white shadow-2 h-full flex flex-column justify-content-between">
          <span class="font-medium text-sm text-primary-100">Total Tickets</span>
          <span class="text-3xl font-bold">{{ groupTickets().length }}</span>
       </div>
    </div>
  </div>

  <!-- Content Section -->
  <div class="grid">
    <!-- Recent Tickets -->
    <div class="col-12 lg:col-8">
      <p-card header="Tickets Recientes" styleClass="h-full shadow-1 border-1 border-surface-200 border-round-xl overflow-hidden">
        <ng-template pTemplate="subtitle">
           Últimos movimientos en el proyecto
        </ng-template>
        
        <p-table [value]="recentTickets()" [rows]="5" styleClass="p-datatable-sm mt-3" responsiveLayout="scroll">
          <ng-template pTemplate="header">
            <tr>
              <th class="bg-transparent border-none text-500 font-semibold uppercase text-xs">Asunto</th>
              <th class="bg-transparent border-none text-500 font-semibold uppercase text-xs">Estado</th>
              <th class="bg-transparent border-none text-500 font-semibold uppercase text-xs">Prioridad</th>
              <th class="bg-transparent border-none text-500 font-semibold uppercase text-xs text-center">Asignado</th>
            </tr>
          </ng-template>
          <ng-template pTemplate="body" let-t>
            <tr class="cursor-pointer hover:bg-surface-50 transition-colors border-bottom-1 border-surface-100" (click)="irTicket(t)">
              <td class="font-medium py-3">{{ t.titulo }}</td>
              <td>
                <p-tag [value]="statusLabel(t.status)" [style]="{'background': statusColor(t.status) + '22', 'color': statusColor(t.status)}" [rounded]="true" />
              </td>
              <td>
                <span class="text-sm px-2 py-1 border-round font-medium" [style.backgroundColor]="getPriorityColor(t.prioridad) + '22'" [style.color]="getPriorityColor(t.prioridad)">
                  {{ t.prioridad }}
                </span>
              </td>
              <td class="text-center">
                @if (getUserName(t.asignadoA); as name) {
                  <p-avatar [label]="name.charAt(0)" shape="circle" size="normal"
                            class="bg-primary text-white" pTooltip="{{name}}" />
                } @else {
                  <i class="pi pi-user text-300 text-xl"></i>
                }
              </td>
            </tr>
          </ng-template>
          <ng-template pTemplate="emptymessage">
            <tr><td colspan="4" class="text-center py-5 text-500">No hay tickets recientes</td></tr>
          </ng-template>
        </p-table>
        
        <ng-template pTemplate="footer">
           <div class="flex justify-content-end p-2">
              <p-button label="Ver todos los tickets" icon="pi pi-arrow-right" iconPos="right" [text]="true" (onClick)="irLista()" />
           </div>
        </ng-template>
      </p-card>
    </div>

    <!-- My Tickets & Team -->
    <div class="col-12 lg:col-4">
      <div class="flex flex-column gap-4 h-full">
        <!-- My Tickets Panel -->
        <p-card header="Mis Tickets" styleClass="shadow-1 border-1 border-surface-200 border-round-xl">
          <div class="flex flex-column gap-2 mt-2">
            @for (t of myTickets(); track t.id) {
              <div class="p-3 border-round-lg bg-surface-50 hover:bg-surface-100 transition-colors cursor-pointer flex align-items-center gap-3" (click)="irTicket(t)">
                <div class="w-1rem h-1rem border-round-circle" [style.backgroundColor]="statusColor(t.status)"></div>
                <div class="flex flex-column flex-1 overflow-hidden">
                  <span class="text-sm font-bold text-900 truncate">{{ t.titulo }}</span>
                  <span class="text-xs text-500">{{ statusLabel(t.status) }}</span>
                </div>
                <i class="pi pi-chevron-right text-400 text-xs"></i>
              </div>
            }
            @if (myTickets().length === 0) {
              <div class="text-center py-4">
                 <i class="pi pi-info-circle text-2xl text-300 mb-2"></i>
                 <p class="text-500 text-sm m-0">No tienes tickets asignados</p>
              </div>
            }
          </div>
        </p-card>

        <!-- Team Panel -->
        <p-card header="Equipo" styleClass="shadow-1 border-1 border-surface-200 border-round-xl flex-1">
           <div class="flex flex-wrap gap-2 mt-2">
             @for (member of groupMembers(); track member.id) {
               <p-avatar [label]="member.nombreCompleto.charAt(0)" shape="circle" size="large"
                         class="bg-blue-100 text-blue-700 font-bold border-2 border-white shadow-1"
                         pTooltip="{{member.nombreCompleto}}" />
             }
           </div>
           <div class="mt-4 text-center">
              <p-button label="Gestionar Miembros" [text]="true" size="small" icon="pi pi-user-plus" *hasPermission="'group:add_member'" (onClick)="irManage()" />
           </div>
        </p-card>
      </div>
    </div>
  </div>
</div>
  `,
  styles: [`
    .dashboard-container { padding:1.5rem; max-width:1200px; margin:0 auto; }
    .group-header { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:1rem; background:#fff; border-radius:14px; padding:1.5rem; margin-bottom:1.5rem; border-left:4px solid var(--gc); box-shadow:0 1px 8px rgba(0,0,0,.06); }
    .group-avatar { width:48px; height:48px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.4rem; font-weight:800; color:#fff; }
    .group-title { font-size:1.5rem; font-weight:800; color:#0c1a2e; margin:0 0 .35rem; }
    .llm-chip { display:inline-flex; align-items:center; gap:.35rem; font-size:.75rem; font-weight:600; padding:.25rem .65rem; border-radius:20px; border:1px solid; }
    .header-actions { display:flex; align-items:center; gap:.5rem; flex-wrap:wrap; }
    .stats-grid { display:grid; grid-template-columns:repeat(5,1fr); gap:1rem; margin-bottom:1.5rem; }
    @media(max-width:900px) { .stats-grid { grid-template-columns:repeat(3,1fr); } }
    @media(max-width:600px) { .stats-grid { grid-template-columns:1fr 1fr; } }
    .stat-card { background:#fff; border-radius:12px; padding:1.25rem 1rem; text-align:center; position:relative; overflow:hidden; box-shadow:0 1px 6px rgba(0,0,0,.06); }
    .stat-card::after { content:''; position:absolute; bottom:0; left:0; height:3px; background:var(--sc); width:100%; }
    .stat-count { display:block; font-size:2rem; font-weight:800; color:#0c1a2e; }
    .stat-label { font-size:.8rem; color:#6b7280; }
    .stat-bar { height:3px; border-radius:2px; margin-top:.75rem; transition:width .6s; }
    .content-grid { display:grid; grid-template-columns:2fr 1fr; gap:1.25rem; }
    @media(max-width:900px) { .content-grid { grid-template-columns:1fr; } }
    .section-card { background:#fff; border-radius:14px; padding:1.25rem; box-shadow:0 1px 8px rgba(0,0,0,.06); }
    .section-header { display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem; }
    .section-title { font-weight:700; color:#0c1a2e; display:flex; align-items:center; gap:.5rem; }
    .ticket-row { cursor:pointer; transition:background .15s; }
    .ticket-row:hover td { background:#f9f5ff !important; }
    .ticket-title-cell { font-weight:500; font-size:.88rem; }
    .status-chip { font-size:.75rem; font-weight:600; padding:.2rem .6rem; border-radius:20px; }
    .priority-text { font-size:.9rem; }
    .my-ticket-item { display:flex; align-items:center; gap:.75rem; padding:.75rem; border-radius:8px; cursor:pointer; transition:background .15s; margin-bottom:.25rem; }
    .my-ticket-item:hover { background:#f9f5ff; }
    .mt-dot { width:10px; height:10px; border-radius:50%; flex-shrink:0; }
    .mt-title { font-weight:600; font-size:.88rem; color:#0c1a2e; }
    .mt-status { font-size:.75rem; color:#9ca3af; }
    .mt-prio { font-size:.9rem; margin-left:auto; }
  `]
})
export class GroupDashboardComponent implements OnInit {
  groupId = '';

  group = computed(() => this.ps.groups().find(g => g.id === this.groupId) ?? null);

  groupTickets = computed(() => this.ps.ticketsByGroup(this.groupId));
  groupMembers = computed(() => this.ps.groupMembers(this.groupId));

  statusStats = computed(() => {
    const tickets = this.groupTickets();
    const total = tickets.length || 1;
    return (['pendiente', 'en_progreso', 'revision', 'hecho', 'bloqueado'] as TicketStatus[]).map(s => ({
      status: s,
      label: STATUS_LABELS[s],
      color: STATUS_COLORS[s],
      count: tickets.filter(t => t.status === s).length,
      pct: Math.round(tickets.filter(t => t.status === s).length / total * 100),
    }));
  });

  recentTickets = computed(() =>
    this.groupTickets()
      .sort((a, b) => new Date(b.fechaCreacion).getTime() - new Date(a.fechaCreacion).getTime())
      .slice(0, 6)
  );

  myTickets = computed(() => {
    const uid = this.ps.currentUser()?.id;
    return this.groupTickets().filter(t => t.asignadoA === uid);
  });

  constructor(private route: ActivatedRoute, private router: Router, private ps: PermissionService) { }

  ngOnInit() {
    this.groupId = this.route.snapshot.paramMap.get('id') ?? '';
    this.ps.setCurrentGroup(this.groupId);
  }

  statusLabel(s: TicketStatus) { return STATUS_LABELS[s]; }
  statusColor(s: TicketStatus) { return STATUS_COLORS[s]; }
  getPriorityColor(p: string) { return (this.ps as any).PRIORITY_MAP?.[p]?.color ?? '#94a3b8'; }

  getUserName(uid: string | null): string | null {
    if (!uid) return null;
    return this.ps.getUserById(uid)?.nombreCompleto ?? null;
  }

  irKanban() { this.router.navigate(['/home/group', this.groupId, 'kanban']); }
  irLista() { this.router.navigate(['/home/group', this.groupId, 'list']); }
  irCrearTicket() { this.router.navigate(['/home/group', this.groupId, 'ticket', 'new']); }
  irManage() { this.router.navigate(['/home/group', this.groupId, 'manage']); }
  irTicket(t: Ticket) { this.router.navigate(['/home/group', this.groupId, 'ticket', t.id]); }
}
