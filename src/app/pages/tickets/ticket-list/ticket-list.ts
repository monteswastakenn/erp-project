import { Component, computed, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { TooltipModule } from 'primeng/tooltip';
import { AvatarModule } from 'primeng/avatar';
import { IconFieldModule } from 'primeng/iconfield';
import { InputIconModule } from 'primeng/inputicon';
import { ToolbarModule } from 'primeng/toolbar';
import { DividerModule } from 'primeng/divider';
import { SelectButtonModule } from 'primeng/selectbutton';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PermissionService, Ticket, TicketStatus, TicketPriority, PRIORITY_MAP } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

const STATUS_OPTS = [
  { label: 'Todos', value: '' },
  { label: 'Pendiente', value: 'pendiente' },
  { label: 'En Progreso', value: 'en_progreso' },
  { label: 'Revisión', value: 'revision' },
  { label: 'Hecho', value: 'hecho' },
  { label: 'Bloqueado', value: 'bloqueado' },
];
const STATUS_COLORS: Record<string, string> = {
  pendiente: '#f59e0b', en_progreso: '#3b82f6', revision: '#8b5cf6', hecho: '#22c55e', bloqueado: '#ef4444'
};

@Component({
  selector: 'app-ticket-list',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, TagModule, InputTextModule, SelectModule,
    ToolbarModule, SelectButtonModule, DividerModule,
    TooltipModule, AvatarModule, IconFieldModule, InputIconModule,
    ToastModule, ConfirmDialogModule, HasPermissionDirective
  ],
  providers: [MessageService, ConfirmationService],
  template: `
<p-toast />
<p-confirmdialog />

<div class="p-4 md:p-5">
  <!-- Header & Toolbar -->
  <div class="flex flex-column gap-4 mb-5">
    <div class="flex align-items-center justify-content-between">
      <div class="flex align-items-center gap-3">
        <p-button icon="pi pi-arrow-left" [text]="true" severity="secondary" 
                  (onClick)="router.navigate(['/home/group', groupId])" />
        <div>
           <h2 class="text-2xl font-bold text-900 m-0">Tickets del Proyecto</h2>
           <span class="text-sm font-medium" [style.color]="group()?.color">{{ group()?.nombre }}</span>
        </div>
      </div>
      <p-button *hasPermission="'ticket:create'" label="Nuevo Ticket" icon="pi pi-plus" 
                (onClick)="irKanban()" raised />
    </div>

    <div class="flex flex-column lg:flex-row lg:align-items-center justify-content-between gap-3 bg-card p-3 border-round-xl shadow-1 border-1 border-surface-200">
      <div class="flex flex-wrap align-items-center gap-2">
        <p-selectButton [options]="[
          {label: 'Todos', value: ''},
          {label: 'Mis', value: 'mine'},
          {label: 'Sin asignar', value: 'unassigned'},
          {label: 'Alta', value: 'high'}
        ]" [(ngModel)]="localQFilter" (onChange)="onFilter()"></p-selectButton>
        
        <p-divider layout="vertical" class="hidden lg:block" />
        
        <p-select [(ngModel)]="filterStatus" [options]="statusOpts" optionLabel="label" optionValue="value"
                  (onChange)="onFilter()" placeholder="Estado" class="w-full md:w-12rem" />
                  
        <p-select [(ngModel)]="filterAssignee" [options]="assigneeOpts()" optionLabel="label" optionValue="value"
                  (onChange)="onFilter()" placeholder="Asignado" class="w-full md:w-14rem" [showClear]="true" />
      </div>

      <div class="flex align-items-center gap-2">
        <p-iconfield class="w-full md:w-auto">
          <p-inputicon class="pi pi-search" />
          <input pInputText [(ngModel)]="search" placeholder="Buscar..." 
                 class="w-full md:w-15rem p-inputtext-sm" (ngModelChange)="onFilter()" />
        </p-iconfield>
        <p-button icon="pi pi-filter-slash" [text]="true" severity="secondary" (onClick)="clearFilters()" pTooltip="Limpiar" />
      </div>
    </div>
  </div>

  <!-- Table Section -->
  <div class="bg-card border-round-xl shadow-1 border-1 border-surface-200 overflow-hidden">
    <p-table [value]="filtered()" [paginator]="true" [rows]="10"
             [rowsPerPageOptions]="[10,20,50]"
             [sortField]="'fechaCreacion'" [sortOrder]="-1"
             styleClass="p-datatable-sm"
             [rowHover]="true">
      <ng-template pTemplate="header">
        <tr>
          <th pSortableColumn="id" style="width:100px">ID <p-sortIcon field="id" /></th>
          <th pSortableColumn="titulo">ASUNTO <p-sortIcon field="titulo" /></th>
          <th pSortableColumn="status" style="width:160px">ESTADO <p-sortIcon field="status" /></th>
          <th pSortableColumn="prioridad" style="width:140px">PRIORIDAD <p-sortIcon field="prioridad" /></th>
          <th style="width:200px">ASIGNADO</th>
          <th pSortableColumn="fechaLimite" style="width:160px">VENCE <p-sortIcon field="fechaLimite" /></th>
          <th class="text-center" style="width:120px">ACCIONES</th>
        </tr>
      </ng-template>
      <ng-template pTemplate="body" let-t>
        <tr class="cursor-pointer hover:bg-surface-50 transition-colors" (click)="irTicket(t)">
          <td><span class="text-xs font-mono text-500">#{{ t.id }}</span></td>
          <td class="font-bold text-900">{{ t.titulo }}</td>
          <td>
            <p-tag [value]="statusLabel(t.status)" 
                   [style]="{'background': statusColor(t.status) + '15', 'color': statusColor(t.status), 'border': '1px solid ' + statusColor(t.status) + '30'}" 
                   [rounded]="true" />
          </td>
          <td>
            <div class="flex align-items-center gap-2">
               <div class="w-0-5rem h-1rem border-round" [style.backgroundColor]="getPrioColor(t.prioridad)"></div>
               <span class="text-sm font-semibold capitalize">{{ t.prioridad.replace('_', ' ') }}</span>
            </div>
          </td>
          <td>
            @if (getAssignee(t.asignadoA); as name) {
              <div class="flex align-items-center gap-2">
                <p-avatar [label]="name.charAt(0)" shape="circle" size="normal"
                          class="bg-primary text-white" />
                <span class="text-sm font-medium">{{ name }}</span>
              </div>
            } @else {
              <span class="text-xs text-400 font-italic">Sin asignar</span>
            }
          </td>
          <td>
            @if (t.fechaLimite) {
              <div class="flex align-items-center gap-2" [class.text-red-500]="isOverdue(t.fechaLimite)">
                <i class="pi pi-calendar text-xs"></i>
                <span class="text-sm font-medium">{{ formatDate(t.fechaLimite) }}</span>
              </div>
            } @else {
              <span class="text-sm text-300">—</span>
            }
          </td>
          <td (click)="$event.stopPropagation()" class="text-center">
            <div class="flex justify-content-center gap-1">
              <p-button icon="pi pi-pencil" [text]="true" size="small" (onClick)="irTicket(t)" />
              <p-button *hasPermission="'ticket:delete'" icon="pi pi-trash" [text]="true" severity="danger"
                        size="small" (onClick)="eliminar(t)" />
            </div>
          </td>
        </tr>
      </ng-template>
      <ng-template pTemplate="emptymessage">
        <tr>
          <td colspan="7" class="text-center py-8">
            <i class="pi pi-search text-4xl text-200 mb-3"></i>
            <p class="text-500 m-0">No se encontraron tickets.</p>
          </td>
        </tr>
      </ng-template>
    </p-table>
  </div>
</div>
`,
  styles: [`
`]
})
export class TicketListComponent implements OnInit {
  groupId = '';
  search = '';
  filterStatus = '';
  filterAssignee = '';
  qFilter = signal('');
  statusOpts = STATUS_OPTS;

  group = computed(() => this.ps.groups().find(g => g.id === this.groupId) ?? null);

  assigneeOpts = computed(() => [
    { label: 'Todos', value: '' },
    ...this.ps.groupMembers(this.groupId).map(u => ({ label: u.nombreCompleto, value: u.id }))
  ]);

  private _filtered = signal<Ticket[]>([]);
  filtered = computed(() => this._filtered());

  localQFilter = '';

  constructor(private route: ActivatedRoute, public router: Router, private ps: PermissionService,
    private msg: MessageService, private confirm: ConfirmationService) { }

  ngOnInit() {
    this.groupId = this.route.snapshot.paramMap.get('id') ?? '';
    this.ps.setCurrentGroup(this.groupId);
    this.onFilter();
  }

  onFilter() {
    this.qFilter.set(this.localQFilter);
    let tickets = this.ps.ticketsByGroup(this.groupId);
    const uid = this.ps.currentUser()?.id;
    if (this.qFilter() === 'mine') tickets = tickets.filter(t => t.asignadoA === uid);
    else if (this.qFilter() === 'unassigned') tickets = tickets.filter(t => !t.asignadoA);
    else if (this.qFilter() === 'high') tickets = tickets.filter(t => ['critica', 'alta'].includes(t.prioridad));
    if (this.filterStatus) tickets = tickets.filter(t => t.status === this.filterStatus);
    if (this.filterAssignee) tickets = tickets.filter(t => t.asignadoA === this.filterAssignee);
    if (this.search) {
      const s = this.search.toLowerCase();
      tickets = tickets.filter(t => t.titulo.toLowerCase().includes(s) || t.descripcion.toLowerCase().includes(s));
    }
    this._filtered.set(tickets);
  }

  statusLabel(s: string) { return STATUS_OPTS.find(o => o.value === s)?.label ?? s; }
  statusColor(s: string) { return STATUS_COLORS[s] ?? '#9ca3af'; }
  getPrioColor(p: TicketPriority) { return PRIORITY_MAP[p]?.color ?? '#9ca3af'; }
  getAssignee(uid: string | null) { return uid ? this.ps.getUserById(uid)?.nombreCompleto : null; }
  formatDate(d: string) { return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); }
  isOverdue(d: string) { return new Date(d) < new Date(); }

  irTicket(t: Ticket) { this.router.navigate(['/home/group', this.groupId, 'ticket', t.id]); }
  irKanban() { this.router.navigate(['/home/group', this.groupId, 'kanban']); }
  clearFilters() {
    this.search = '';
    this.filterStatus = '';
    this.filterAssignee = '';
    this.localQFilter = '';
    this.onFilter();
  }

  eliminar(t: Ticket) {
    this.confirm.confirm({
      message: `¿Eliminar el ticket "${t.titulo}" ? `,
      header: 'Confirmar eliminación',
      icon: 'pi pi-trash',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.ps.deleteTicket(t.id);
        this.onFilter();
        this.msg.add({ severity: 'success', summary: 'Ticket eliminado', life: 2500 });
      }
    });
  }
}
