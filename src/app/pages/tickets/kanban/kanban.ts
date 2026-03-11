import { Component, computed, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { TooltipModule } from 'primeng/tooltip';
import { SelectButtonModule } from 'primeng/selectbutton';
import { InputTextModule } from 'primeng/inputtext';
import { DialogModule } from 'primeng/dialog';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { DividerModule } from 'primeng/divider';
import { ToastModule } from 'primeng/toast';
import { MessageService } from 'primeng/api';
import { PermissionService, Ticket, TicketStatus, TicketPriority, PRIORITY_MAP } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

const COLUMNS: { status: TicketStatus; label: string; icon: string; color: string }[] = [
  { status: 'pendiente', label: 'Pendiente', icon: 'pi-clock', color: '#f59e0b' },
  { status: 'en_progreso', label: 'En Progreso', icon: 'pi-spinner', color: '#3b82f6' },
  { status: 'revision', label: 'Revisión', icon: 'pi-eye', color: '#8b5cf6' },
  { status: 'hecho', label: 'Hecho', icon: 'pi-check-circle', color: '#22c55e' },
  { status: 'bloqueado', label: 'Bloqueado', icon: 'pi-ban', color: '#ef4444' },
];

@Component({
  selector: 'app-kanban',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, CardModule, TagModule, BadgeModule, AvatarModule,
    TooltipModule, SelectButtonModule, InputTextModule,
    DialogModule, TextareaModule, SelectModule,
    DatePickerModule, DividerModule, ToastModule, HasPermissionDirective
  ],
  providers: [MessageService],
  template: `
<p-toast />
<div class="h-screen flex flex-column overflow-hidden bg-surface-50">
  <!-- Toolbar -->
  <div class="flex align-items-center justify-content-between px-4 py-3 bg-card border-bottom-1 border-surface-200 shadow-1 z-1">
    <div class="flex align-items-center gap-3">
      <p-button icon="pi pi-arrow-left" [text]="true" severity="secondary"
                (onClick)="router.navigate(['/home/group', groupId])" />
      <div>
        <h1 class="text-xl font-bold text-900 m-0">Panel Kanban</h1>
        <p class="text-xs text-500 m-0 font-medium" [style.color]="group()?.color">{{ group()?.nombre }}</p>
      </div>
    </div>
    
    <div class="flex align-items-center gap-2">
      <p-selectButton [options]="[
        {label: 'Todos', value: 'all'},
        {label: 'Mis', value: 'mine'},
        {label: 'Alta', value: 'high'}
      ]" [(ngModel)]="localFilter" (onChange)="filterMode.set(localFilter)"></p-selectButton>
      
      <p-divider layout="vertical" />
      
      <p-button *hasPermission="'ticket:create'" label="Nuevo Ticket" icon="pi pi-plus"
                (onClick)="openCreate()" raised severity="primary" />
    </div>
  </div>

  <!-- Board Area -->
  <div class="flex-1 overflow-x-auto p-4">
    <div class="flex gap-4 h-full min-w-max">
      @for (col of columns; track col.status) {
        <div class="kanban-column flex flex-column bg-surface-100 border-round-xl w-20rem shadow-1 border-1 border-surface-200"
             (dragover)="$event.preventDefault()"
             (drop)="onDrop($event, col.status)">
          
          <!-- Column Header -->
          <div class="p-3 flex align-items-center justify-content-between border-bottom-1 border-surface-200 bg-card border-round-top-xl">
            <div class="flex align-items-center gap-2">
              <i [class]="'pi ' + col.icon" [style.color]="col.color"></i>
              <span class="font-bold text-800 uppercase text-xs tracking-wider">{{ col.label }}</span>
            </div>
            <p-badge [value]="getColTickets(col.status).length" [style]="{'background': col.color}" />
          </div>

          <!-- Column Body (Scrollable) -->
          <div class="flex-1 overflow-y-auto p-2 flex flex-column gap-2 kanban-drop-zone">
            @for (t of getColTickets(col.status); track t.id) {
              <div class="ticket-card bg-card p-3 border-round-lg shadow-1 border-1 border-surface-200 cursor-grab active:cursor-grabbing transition-all transition-duration-200 hover:shadow-3 hover:border-primary-300 relative overflow-hidden"
                   draggable="true"
                   (dragstart)="onDragStart($event, t)"
                   (click)="irTicket(t)">
                
                <!-- Left Accent -->
                <div class="absolute top-0 left-0 w-1 h-full" [style.backgroundColor]="getPrioColor(t.prioridad)"></div>
                
                <div class="flex flex-column gap-2">
                   <div class="flex align-items-start justify-content-between gap-2">
                      <span class="text-sm font-bold text-900 line-height-2">{{ t.titulo }}</span>
                      <span class="text-xs font-mono text-400">#{{ t.id }}</span>
                   </div>
                   
                   <p class="text-xs text-600 m-0 line-clamp-2 line-height-3" *ngIf="t.descripcion">
                      {{ t.descripcion }}
                   </p>

                   <div class="flex align-items-center justify-content-between mt-1">
                      <div class="flex align-items-center gap-2">
                         @if (t.fechaLimite) {
                           <p-tag severity="secondary" [rounded]="true" class="opacity-80">
                              <div class="flex align-items-center gap-1 px-1">
                                 <i class="pi pi-calendar text-xs" [class.text-red-500]="isOverdue(t.fechaLimite)"></i>
                                 <span class="text-xs font-medium" [class.text-red-500]="isOverdue(t.fechaLimite)">{{ formatDate(t.fechaLimite) }}</span>
                              </div>
                           </p-tag>
                         }
                      </div>
                      
                      @if (getAssignee(t.asignadoA); as name) {
                        <p-avatar [label]="name.charAt(0)" shape="circle" size="normal"
                                  class="bg-primary text-white border-1 border-white shadow-1"
                                  [pTooltip]="name" tooltipPosition="top" 
                                  [style]="{'width':'24px','height':'24px','font-size':'.7rem'}" />
                      }
                   </div>
                </div>
              </div>
            }
            
            @if (getColTickets(col.status).length === 0) {
              <div class="flex-1 flex flex-column align-items-center justify-content-center border-2 border-dashed border-surface-300 border-round-lg py-5 opacity-40">
                 <i class="pi pi-plus-circle text-2xl mb-2"></i>
                 <span class="text-xs font-bold uppercase tracking-tight">Soltar aquí</span>
              </div>
            }
          </div>
        </div>
      }
    </div>
  </div>
</div>

<!-- Transition Layer for dragging -->
<div #dragPreview class="fixed top-0 left-0 pointer-events-none opacity-0 z-50"></div>

<!-- Dialog Crear Ticket -->
<p-dialog header="Nuevo Ticket" [(visible)]="showCreate" [modal]="true" 
          [style]="{width: '450px'}" [draggable]="false" [resizable]="false"
          styleClass="p-fluid border-round-2xl">
  <div class="flex flex-column gap-4 pt-3">
    <div class="field m-0">
      <label class="text-sm font-bold text-700 block mb-2">Asunto del Ticket</label>
      <input pInputText [(ngModel)]="form.titulo" placeholder="Ej. Bug en el login de nómina" />
    </div>
    
    <div class="field m-0">
      <label class="text-sm font-bold text-700 block mb-2">Descripción</label>
      <textarea pTextarea [(ngModel)]="form.descripcion" rows="3" placeholder="Describe los detalles..."></textarea>
    </div>
    
    <div class="grid">
      <div class="col-6">
        <label class="text-sm font-bold text-700 block mb-2">Estado</label>
        <p-select [(ngModel)]="form.status" [options]="statusOptions" optionLabel="label" optionValue="value" appendTo="body" />
      </div>
      <div class="col-6">
        <label class="text-sm font-bold text-700 block mb-2">Prioridad</label>
        <p-select [(ngModel)]="form.prioridad" [options]="priorityOptions" optionLabel="label" optionValue="value" appendTo="body" />
      </div>
    </div>
    
    <div class="grid">
      <div class="col-6">
        <label class="text-sm font-bold text-700 block mb-2">Asignar a</label>
        <p-select [(ngModel)]="form.asignadoA" [options]="memberOptions()" optionLabel="label" optionValue="value" [showClear]="true" placeholder="Sin asignar" appendTo="body" />
      </div>
      <div class="col-6">
        <label class="text-sm font-bold text-700 block mb-2">Vencimiento</label>
        <p-datepicker [(ngModel)]="form.fechaLimite" dateFormat="dd/mm/yy" [showIcon]="true" appendTo="body" />
      </div>
    </div>
  </div>
  <ng-template pTemplate="footer">
     <div class="flex gap-2 pt-2">
        <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="showCreate = false" class="flex-1" />
        <p-button label="Crear Ticket" icon="pi pi-check" (onClick)="crearTicket()" [disabled]="!form.titulo.trim()" class="flex-1" />
     </div>
  </ng-template>
</p-dialog>
`,
  styles: [`
    :host ::ng-deep .p-selectbutton .p-button { font-size: 0.8rem; padding: 0.5rem 1rem; }
    .kanban-drop-zone { min-height: 100px; }
    .ticket-card:active { cursor: grabbing; }
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class KanbanComponent implements OnInit {
  groupId = '';
  columns = COLUMNS;
  filterMode = signal<'all' | 'mine' | 'unassigned' | 'high'>('all');
  showCreate = false;
  draggedTicketId: string | null = null;
  localFilter: 'all' | 'mine' | 'unassigned' | 'high' = 'all';

  form = {
    titulo: '', descripcion: '', status: 'pendiente' as TicketStatus,
    prioridad: 'media' as TicketPriority, asignadoA: null as string | null, fechaLimite: null as Date | null
  };

  group = computed(() => this.ps.groups().find(g => g.id === this.groupId) ?? null);

  statusOptions = COLUMNS.map(c => ({ label: c.label, value: c.status }));
  priorityOptions = Object.entries(PRIORITY_MAP).map(([v, d]) => ({ label: d.label, value: v as TicketPriority }));

  memberOptions = computed(() =>
    this.ps.groupMembers(this.groupId).map(u => ({ label: u.nombreCompleto, value: u.id }))
  );

  allTickets = computed(() => {
    const tickets = this.ps.ticketsByGroup(this.groupId);
    const uid = this.ps.currentUser()?.id;
    const mode = this.filterMode();
    if (mode === 'mine') return tickets.filter(t => t.asignadoA === uid);
    if (mode === 'unassigned') return tickets.filter(t => !t.asignadoA);
    if (mode === 'high') return tickets.filter(t => ['critica', 'alta'].includes(t.prioridad));
    return tickets;
  });

  constructor(private route: ActivatedRoute, public router: Router, private ps: PermissionService, private msg: MessageService) { }

  ngOnInit() {
    this.groupId = this.route.snapshot.paramMap.get('id') ?? '';
    this.ps.setCurrentGroup(this.groupId);
  }

  getColTickets(status: TicketStatus) {
    return this.allTickets().filter(t => t.status === status);
  }

  getPrioColor(p: TicketPriority) { return PRIORITY_MAP[p]?.color ?? '#9ca3af'; }
  getAssignee(uid: string | null) { return uid ? this.ps.getUserById(uid)?.nombreCompleto : null; }
  formatDate(d: string) { return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short' }); }
  isOverdue(d: string) { return new Date(d) < new Date(); }

  onDragStart(event: DragEvent, t: Ticket) {
    this.draggedTicketId = t.id;
    event.dataTransfer?.setData('ticketId', t.id);
  }

  onDrop(event: DragEvent, newStatus: TicketStatus) {
    event.preventDefault();
    const ticketId = event.dataTransfer?.getData('ticketId') ?? this.draggedTicketId;
    if (!ticketId) return;
    if (!this.ps.has('ticket:change_status')) {
      this.msg.add({ severity: 'warn', summary: 'Sin permiso', detail: 'No tienes permiso para cambiar estado.', life: 3000 });
      return;
    }
    const user = this.ps.currentUser()!;
    this.ps.updateTicket(ticketId, { status: newStatus }, user);
    this.draggedTicketId = null;
  }

  irTicket(t: Ticket) { this.router.navigate(['/home/group', this.groupId, 'ticket', t.id]); }

  openCreate() {
    this.form = { titulo: '', descripcion: '', status: 'pendiente', prioridad: 'media', asignadoA: null, fechaLimite: null };
    this.showCreate = true;
  }

  crearTicket() {
    if (!this.form.titulo.trim()) return;
    const user = this.ps.currentUser()!;
    this.ps.createTicket({
      groupId: this.groupId,
      titulo: this.form.titulo,
      descripcion: this.form.descripcion,
      status: this.form.status,
      prioridad: this.form.prioridad,
      asignadoA: this.form.asignadoA,
      creadoPor: user.id,
      fechaLimite: this.form.fechaLimite ? this.form.fechaLimite.toISOString() : null,
    });
    this.msg.add({ severity: 'success', summary: 'Ticket creado', life: 2500 });
    this.showCreate = false;
  }
}
