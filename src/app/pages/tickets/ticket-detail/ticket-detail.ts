import { Component, computed, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TextareaModule } from 'primeng/textarea';
import { SelectModule } from 'primeng/select';
import { DatePickerModule } from 'primeng/datepicker';
import { TagModule } from 'primeng/tag';
import { AvatarModule } from 'primeng/avatar';
import { DividerModule } from 'primeng/divider';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { BadgeModule } from 'primeng/badge';
import { TabsModule } from 'primeng/tabs';
import { TimelineModule } from 'primeng/timeline';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PermissionService, Ticket, TicketStatus, TicketPriority, PRIORITY_MAP } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

const STATUS_OPTS = [
  { label: 'Pendiente', value: 'pendiente', color: '#f59e0b' },
  { label: 'En Progreso', value: 'en_progreso', color: '#3b82f6' },
  { label: 'Revisión', value: 'revision', color: '#8b5cf6' },
  { label: 'Hecho', value: 'hecho', color: '#22c55e' },
  { label: 'Bloqueado', value: 'bloqueado', color: '#ef4444' },
];

@Component({
  selector: 'app-ticket-detail',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, InputTextModule, TextareaModule, SelectModule,
    DatePickerModule, TagModule, AvatarModule, DividerModule,
    ToastModule, ConfirmDialogModule, TabsModule, TimelineModule,
    BadgeModule, HasPermissionDirective
  ],
  providers: [MessageService, ConfirmationService],
  template: `
<p-toast />
<p-confirmdialog />

<div class="h-screen flex flex-column bg-surface-50 overflow-hidden" *ngIf="ticket(); else noTicket">
  <!-- Top Navigation & Actions -->
  <div class="flex align-items-center justify-content-between px-4 py-3 bg-card border-bottom-1 border-surface-200 shadow-1 z-1">
    <div class="flex align-items-center gap-3">
      <p-button icon="pi pi-arrow-left" [text]="true" severity="secondary"
                (onClick)="router.navigate(['/home/group', groupId, 'kanban'])" />
      <div class="flex align-items-center gap-2">
        <p-tag [value]="ticket()!.id" class="font-mono text-xs opacity-70" />
        <h1 class="text-lg font-bold text-900 m-0 line-height-1">Detalle del Ticket</h1>
      </div>
    </div>
    
    <div class="flex align-items-center gap-2">
      <p-button *hasPermission="'ticket:delete'" icon="pi pi-trash" [text]="true" severity="danger" 
                (onClick)="eliminar()" pTooltip="Eliminar" tooltipPosition="bottom" />
      <p-button *ngIf="canEdit()" label="Guardar" icon="pi pi-check" severity="primary" raised
                (onClick)="guardar()" [disabled]="!dirty" />
    </div>
  </div>

  <div class="flex-1 overflow-y-auto p-4 md:p-5">
    <div class="max-width-1200 mx-auto grid">
      
      <!-- Left Column: Primary Content -->
      <div class="col-12 lg:col-8 pr-0 lg:pr-4 flex flex-column gap-4">
        
        <!-- Main Info Card -->
        <div class="bg-card p-4 border-round-xl shadow-1 border-1 border-surface-200">
           <div class="flex flex-column gap-4">
              <div class="field-group m-0">
                <label class="text-xs font-bold text-500 uppercase tracking-wider mb-2 block">Título del Ticket</label>
                @if (canEdit()) {
                  <input pInputText [(ngModel)]="form.titulo" (ngModelChange)="dirty = true" 
                         class="text-xl font-bold w-full p-3 border-round-lg" />
                } @else {
                  <h2 class="text-2xl font-extrabold text-900 m-0">{{ ticket()!.titulo }}</h2>
                }
              </div>

              <div class="field-group m-0">
                <label class="text-xs font-bold text-500 uppercase tracking-wider mb-2 block">Descripción</label>
                @if (canEdit()) {
                  <textarea pTextarea [(ngModel)]="form.descripcion" (ngModelChange)="dirty = true"
                            rows="6" class="w-full p-3 border-round-lg resize-none" 
                            placeholder="Añade una descripción detallada..."></textarea>
                } @else {
                  <p class="text-base text-700 m-0 line-height-3 white-space-pre-wrap">
                    {{ ticket()!.descripcion || 'Sin descripción.' }}
                  </p>
                }
              </div>
           </div>
        </div>

        <!-- Tabs: Activity -->
        <div class="bg-card border-round-xl shadow-1 border-1 border-surface-200 overflow-hidden">
          <p-tabs value="0">
            <p-tablist class="bg-surface-50">
              <p-tab value="0">
                <i class="pi pi-comments mr-2"></i>Comentarios 
                <p-badge [value]="ticket()!.comments.length" severity="secondary" class="ml-2" />
              </p-tab>
              <p-tab value="1"><i class="pi pi-history mr-2"></i>Actividad</p-tab>
            </p-tablist>
            
            <p-tabpanels class="p-4">
              <!-- Comentarios -->
              <p-tabpanel value="0">
                <div class="flex flex-column gap-5">
                  @for (c of ticket()!.comments; track c.id) {
                    <div class="flex gap-3">
                      <p-avatar [label]="c.userName.charAt(0)" shape="circle" size="normal"
                                class="bg-primary-100 text-primary-700 font-bold flex-shrink-0" />
                      <div class="flex-1 flex flex-column gap-1">
                        <div class="flex align-items-center justify-content-between">
                          <span class="font-bold text-900 text-sm">{{ c.userName }}</span>
                          <span class="text-xs text-500">{{ formatDateTime(c.createdAt) }}</span>
                        </div>
                        <div class="bg-surface-50 p-3 border-round-lg border-1 border-surface-100">
                          <p class="m-0 text-sm text-700 line-height-3">{{ c.text }}</p>
                        </div>
                      </div>
                    </div>
                  }
                  
                  @if (ticket()!.comments.length === 0) {
                    <div class="text-center py-5 opacity-40">
                       <i class="pi pi-comments text-4xl mb-2"></i>
                       <p class="m-0 text-sm font-medium">No hay comentarios aún.</p>
                    </div>
                  }

                  <p-divider class="my-0" />
                  
                  <div *hasPermission="'ticket:comment'" class="flex gap-3">
                    <p-avatar [label]="currentUser()!.nombreCompleto.charAt(0)" shape="circle" size="normal"
                              class="bg-surface-200 text-surface-700 flex-shrink-0" />
                    <div class="flex-1 flex flex-column gap-2">
                      <textarea pTextarea [(ngModel)]="newComment" rows="3" 
                                class="w-full p-3 border-round-lg border-1 border-surface-300 shadow-sm"
                                placeholder="Escribe un comentario o actualización..."></textarea>
                      <div class="flex justify-content-end">
                        <p-button label="Publicar" icon="pi pi-send" size="small"
                                  [disabled]="!newComment.trim()" (onClick)="addComment()" />
                      </div>
                    </div>
                  </div>
                </div>
              </p-tabpanel>

              <!-- Historial -->
              <p-tabpanel value="1">
                <div class="history-list flex flex-column">
                  @for (h of ticket()!.history; track h.id) {
                    <div class="relative pl-5 py-3 border-left-1 border-surface-200">
                      <div class="absolute left-0 top-0 mt-3 flex align-items-center justify-content-center bg-surface-50 border-1 border-surface-200 border-circle" 
                           style="width: 14px; height: 14px; margin-left: -7.5px">
                        <div class="w-1 h-1 bg-surface-400 border-circle text-center" style="width: 6px; height: 6px"></div>
                      </div>
                      <div class="flex flex-column gap-1">
                        <div class="text-sm">
                           <span class="font-bold text-900">{{ h.userName }}</span>
                           <span class="text-600"> actualizó </span>
                           <span class="font-medium text-primary text-xs uppercase tracking-tight">{{ h.field }}</span>
                        </div>
                        <div class="flex align-items-center flex-wrap gap-2 text-xs">
                           <span class="text-red-400 line-through px-2 py-1 bg-red-50 border-round">{{ h.oldValue || '—' }}</span>
                           <i class="pi pi-arrow-right text-400" style="font-size: 0.6rem"></i>
                           <span class="text-green-600 font-bold px-2 py-1 bg-green-50 border-round">{{ h.newValue || '—' }}</span>
                        </div>
                        <span class="text-xs text-400 mt-1">{{ formatDateTime(h.changedAt) }}</span>
                      </div>
                    </div>
                  }
                  @if (ticket()!.history.length === 0) {
                    <p class="text-center py-5 text-500 text-sm italic">Sin cambios registrados.</p>
                  }
                </div>
              </p-tabpanel>
            </p-tabpanels>
          </p-tabs>
        </div>
      </div>

      <!-- Right Column: Sidebar Meta -->
      <div class="col-12 lg:col-4 mt-4 lg:mt-0">
        <div class="sticky top-0 bg-card p-4 border-round-xl shadow-1 border-1 border-surface-200">
          <h3 class="text-sm font-bold text-900 uppercase tracking-widest mb-4 flex align-items-center gap-2">
            <i class="pi pi-info-circle text-primary"></i> Atributos
          </h3>
          
          <div class="flex flex-column gap-4">
            <!-- Dynamic Form or Display -->
            <div class="flex flex-column gap-1">
              <label class="text-xs font-bold text-500 uppercase tracking-tighter">Estado</label>
              @if (canEdit() || canChangeStatus()) {
                <p-select [(ngModel)]="form.status" [options]="statusOpts" optionLabel="label" optionValue="value"
                          (onChange)="dirty = true" class="w-full" appendTo="body">
                  <ng-template let-option pTemplate="item">
                    <div class="flex align-items-center gap-2">
                      <div class="w-1rem h-1rem border-circle" [style.background]="option.color"></div>
                      <span>{{ option.label }}</span>
                    </div>
                  </ng-template>
                </p-select>
              } @else {
                <p-tag [value]="statusLabel(ticket()!.status)" 
                       [style]="{'background': statusColor(ticket()!.status) + '15', 'color': statusColor(ticket()!.status)}"
                       class="mt-1" rounded />
              }
            </div>

            <div class="flex flex-column gap-1">
              <label class="text-xs font-bold text-500 uppercase tracking-tighter">Prioridad</label>
              @if (canEdit()) {
                <p-select [(ngModel)]="form.prioridad" [options]="prioOpts" optionLabel="label" optionValue="value"
                          (onChange)="dirty = true" class="w-full" appendTo="body" />
              } @else {
                <span class="text-sm font-bold px-3 py-2 border-round-lg bg-surface-100" 
                      [style.color]="getPrioColor(ticket()!.prioridad)">
                  {{ getPrioLabel(ticket()!.prioridad) }}
                </span>
              }
            </div>

            <div class="flex flex-column gap-1">
              <label class="text-xs font-bold text-500 uppercase tracking-tighter">Responsable</label>
              @if (canEdit()) {
                 <p-select [(ngModel)]="form.asignadoA" [options]="memberOpts()" optionLabel="label" optionValue="value"
                           [showClear]="true" placeholder="Por asignar" (onChange)="dirty = true" class="w-full" appendTo="body">
                   <ng-template let-option pTemplate="item">
                      <div class="flex align-items-center gap-2">
                         <p-avatar [label]="option.label.charAt(0)" shape="circle" size="normal" class="bg-primary-100 text-primary-700" [style]="{width: '20px', height: '20px', 'font-size': '0.6rem'}" />
                         <span>{{ option.label }}</span>
                      </div>
                   </ng-template>
                 </p-select>
              } @else {
                <div class="flex align-items-center gap-2 mt-1">
                   <p-avatar *ngIf="ticket()!.asignadoA" [label]="getAssigneeName(ticket()!.asignadoA).charAt(0)" 
                             shape="circle" size="normal" class="bg-surface-200 text-surface-700" [style]="{width: '26px', height: '26px', 'font-size': '0.7rem'}" />
                   <span class="text-sm font-medium">{{ getAssigneeName(ticket()!.asignadoA) }}</span>
                </div>
              }
            </div>

            <div class="flex flex-column gap-1">
              <label class="text-xs font-bold text-500 uppercase tracking-tighter">Fecha Límite</label>
              @if (canEdit()) {
                <p-datepicker [(ngModel)]="form.fechaLimite" dateFormat="dd/mm/yy" [showIcon]="true"
                            (onSelect)="dirty = true" class="w-full" appendTo="body" />
              } @else {
                 <div class="flex align-items-center gap-2 mt-1" [class.text-red-500]="ticket()!.fechaLimite && isOverdue(ticket()!.fechaLimite!)">
                    <i class="pi pi-calendar text-xs"></i>
                    <span class="text-sm font-medium">{{ formatDate(ticket()!.fechaLimite!) }}</span>
                 </div>
              }
            </div>

            <p-divider class="my-2" />

            <div class="grid grid-nogutter">
               <div class="col-6 flex flex-column gap-1">
                  <label class="text-xs font-medium text-400 italic">Creado por</label>
                  <span class="text-xs font-bold text-600">{{ getAssigneeName(ticket()!.creadoPor) }}</span>
               </div>
               <div class="col-6 flex flex-column gap-1 align-items-end">
                  <label class="text-xs font-medium text-400 italic">Fecha</label>
                  <span class="text-xs font-bold text-600">{{ formatDate(ticket()!.fechaCreacion) }}</span>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<ng-template #noTicket>
  <div class="h-screen flex flex-column align-items-center justify-content-center bg-surface-50">
    <div class="text-center p-6 bg-card border-round-3xl shadow-3 border-1 border-surface-200">
       <i class="pi pi-search text-6xl text-primary-200 mb-4 scalein animation-duration-500"></i>
       <h2 class="text-2xl font-bold text-900 m-0 mb-2">Ticket no encontrado</h2>
       <p class="text-500 mb-5">El ticket que buscas no existe o ha sido eliminado.</p>
       <p-button label="Ir al Dashboard" icon="pi pi-home" raised (onClick)="router.navigate(['/home'])" />
    </div>
  </div>
</ng-template>
`,
  styles: [`
    .max-width-1200 { max-width: 1200px; }
    :host ::ng-deep .p-tablist-tab-list { border-bottom: none !important; }
    :host ::ng-deep .p-tabs { background: transparent !important; }
    :host ::ng-deep .p-tabpanel { padding: 0 !important; }
    .line-clamp-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
    .resize-none { resize: none; }
  `]
})
export class TicketDetailComponent implements OnInit {
  groupId = '';
  ticketId = '';
  dirty = false;
  newComment = '';

  form = {
    titulo: '', descripcion: '', status: 'pendiente' as TicketStatus,
    prioridad: 'media' as TicketPriority, asignadoA: null as string | null, fechaLimite: null as Date | null
  };

  ticket = computed(() => this.ps.tickets().find(t => t.id === this.ticketId) ?? null);
  group = computed(() => this.ps.groups().find(g => g.id === this.groupId) ?? null);
  currentUser = computed(() => this.ps.currentUser());

  statusOpts = STATUS_OPTS;
  prioOpts = Object.entries(PRIORITY_MAP).map(([v, d]) => ({ label: d.label, value: v as TicketPriority }));

  memberOpts = computed(() =>
    this.ps.groupMembers(this.groupId).map(u => ({ label: u.nombreCompleto, value: u.id }))
  );

  constructor(private route: ActivatedRoute, public router: Router,
    private ps: PermissionService, private msg: MessageService,
    private confirm: ConfirmationService) { }

  ngOnInit() {
    this.groupId = this.route.snapshot.paramMap.get('id') ?? '';
    this.ticketId = this.route.snapshot.paramMap.get('ticketId') ?? '';
    this.ps.setCurrentGroup(this.groupId);
    this.loadForm();
  }

  loadForm() {
    const t = this.ticket();
    if (!t) return;
    this.form = {
      titulo: t.titulo,
      descripcion: t.descripcion,
      status: t.status,
      prioridad: t.prioridad,
      asignadoA: t.asignadoA,
      fechaLimite: t.fechaLimite ? new Date(t.fechaLimite) : null,
    };
    this.dirty = false;
  }

  // El creador puede editar todo; el asignado solo cambia estado/comentarios
  canEdit(): boolean {
    const t = this.ticket();
    if (!t) return false;
    const uid = this.ps.currentUser()?.id;
    return (t.creadoPor === uid && this.ps.has('ticket:edit')) || this.ps.has('ticket:edit');
  }

  canChangeStatus(): boolean {
    const t = this.ticket();
    if (!t) return false;
    const uid = this.ps.currentUser()?.id;
    return t.asignadoA === uid && this.ps.has('ticket:change_status');
  }

  guardar() {
    const user = this.ps.currentUser()!;
    this.ps.updateTicket(this.ticketId, {
      titulo: this.form.titulo,
      descripcion: this.form.descripcion,
      status: this.form.status,
      prioridad: this.form.prioridad,
      asignadoA: this.form.asignadoA,
      fechaLimite: this.form.fechaLimite ? this.form.fechaLimite.toISOString() : null,
    }, user);
    this.msg.add({ severity: 'success', summary: 'Ticket actualizado', life: 2500 });
    this.dirty = false;
  }

  addComment() {
    if (!this.newComment.trim()) return;
    this.ps.addComment(this.ticketId, this.newComment, this.ps.currentUser()!);
    this.newComment = '';
    this.msg.add({ severity: 'success', summary: 'Comentario añadido', life: 2000 });
  }

  eliminar() {
    this.confirm.confirm({
      message: '¿Eliminar este ticket permanentemente?',
      header: 'Eliminar ticket',
      icon: 'pi pi-trash',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.ps.deleteTicket(this.ticketId);
        this.router.navigate(['/home/group', this.groupId, 'kanban']);
      }
    });
  }

  statusLabel(s: string) { return STATUS_OPTS.find(o => o.value === s)?.label ?? s; }
  statusColor(s: string) { return STATUS_OPTS.find(o => o.value === s)?.color ?? '#9ca3af'; }
  getPrioColor(p: TicketPriority) { return PRIORITY_MAP[p]?.color ?? '#9ca3af'; }
  getPrioLabel(p: TicketPriority) { return PRIORITY_MAP[p]?.label ?? p; }
  getAssigneeName(uid: string | null) { return uid ? (this.ps.getUserById(uid)?.nombreCompleto ?? uid) : 'Sin asignar'; }
  formatDate(d: string | null | undefined) { if (!d) return '—'; try { return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); } catch { return d; } }
  formatDateTime(d: string) { return new Date(d).toLocaleString('es-MX', { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }); }
  isOverdue(d: string) { return new Date(d) < new Date(); }
}
