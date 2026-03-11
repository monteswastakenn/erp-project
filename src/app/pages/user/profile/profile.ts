import { Component, computed, OnInit, signal } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { PasswordModule } from 'primeng/password';
import { DatePickerModule } from 'primeng/datepicker';
import { AvatarModule } from 'primeng/avatar';
import { TagModule } from 'primeng/tag';
import { TableModule } from 'primeng/table';
import { DividerModule } from 'primeng/divider';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PermissionService, Ticket, TicketStatus, PRIORITY_MAP, TicketPriority } from '../../../services/permission.service';

const STATUS_COLORS: Record<string, string> = {
  pendiente: '#f59e0b', en_progreso: '#3b82f6', revision: '#8b5cf6', hecho: '#22c55e', bloqueado: '#ef4444'
};
const STATUS_LABELS: Record<string, string> = {
  pendiente: 'Pendiente', en_progreso: 'En Progreso', revision: 'Revisión', hecho: 'Hecho', bloqueado: 'Bloqueado'
};

@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, InputTextModule, PasswordModule, DatePickerModule,
    AvatarModule, TagModule, TableModule, DividerModule,
    ToastModule, ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  template: `
<p-toast />
<p-confirmdialog />

<div class="min-h-screen bg-surface-50 p-4 md:p-6 lg:p-7">
  <div class="max-width-1200 mx-auto">
    <!-- Profile Hero Section -->
    <div class="bg-card border-round-3xl shadow-2 border-1 border-surface-200 overflow-hidden mb-5">
      <div class="relative h-8rem bg-primary-600">
         <div class="absolute bottom-0 left-0 w-full h-full opacity-20" style="background-image: radial-gradient(circle at 2px 2px, white 1px, transparent 0); background-size: 24px 24px;"></div>
      </div>
      <div class="px-5 pb-5 -mt-5">
        <div class="flex flex-column md:flex-row align-items-end gap-4">
          <div class="relative">
            <div class="avatar-container border-round-3xl border-4 border-card shadow-3 bg-white flex align-items-center justify-content-center overflow-hidden" 
                 style="width: 120px; height: 120px;">
              <span class="text-5xl font-bold text-primary">{{ user()?.nombreCompleto?.charAt(0) }}</span>
            </div>
            <div class="absolute bottom-0 right-0 p-1 bg-green-500 border-2 border-card border-circle shadow-1" style="width: 24px; height: 24px;"></div>
          </div>
          
          <div class="flex-1 flex flex-column gap-2 mb-2">
            <h1 class="text-3xl font-extrabold text-900 m-0">{{ user()?.nombreCompleto }}</h1>
            <div class="flex flex-wrap align-items-center gap-3 text-600 font-medium">
              <span class="flex align-items-center gap-1"><i class="pi pi-at text-xs"></i>{{ user()?.usuario }}</span>
              <span class="flex align-items-center gap-1"><i class="pi pi-envelope text-xs"></i>{{ user()?.email }}</span>
            </div>
            <div class="flex flex-wrap gap-2 mt-1">
              @for (p of user()?.permissions?.slice(0,5); track p) {
                <p-tag [value]="p" severity="secondary" class="text-xs uppercase tracking-tight" [rounded]="true" />
              }
              @if ((user()?.permissions?.length ?? 0) > 5) {
                <p-tag [value]="'' + ((user()?.permissions?.length ?? 0) - 5)" severity="info" [rounded]="true" class="text-xs" />
              }
            </div>
          </div>
          
          <div class="flex gap-3 mb-2">
            @for (s of ticketSummary(); track s.status) {
              <div class="flex flex-column align-items-center px-4 py-2 bg-surface-50 border-round-2xl border-1 border-surface-200 shadow-sm">
                <span class="text-2xl font-black" [style.color]="s.color">{{ s.count }}</span>
                <span class="text-xs font-bold text-500 uppercase tracking-tighter">{{ s.label }}</span>
              </div>
            }
          </div>
        </div>
      </div>
    </div>

    <div class="grid">
      <!-- Edit Profile -->
      <div class="col-12 lg:col-5">
        <div class="bg-card p-5 border-round-3xl shadow-2 border-1 border-surface-200">
          <div class="flex align-items-center gap-3 mb-5 pb-2 border-bottom-1 border-surface-100">
            <div class="p-3 bg-primary-50 border-round-2xl">
              <i class="pi pi-user-edit text-primary text-xl"></i>
            </div>
            <div>
              <h2 class="text-xl font-bold text-900 m-0">Editar Perfil</h2>
              <p class="text-xs text-500 m-0">Actualiza tu información personal</p>
            </div>
          </div>
          
          <div class="flex flex-column gap-4">
            <div class="field m-0">
               <label class="text-sm font-bold text-700 block mb-2">Nombre Completo</label>
               <input pInputText [(ngModel)]="form.nombreCompleto" class="w-full p-3 border-round-xl" />
            </div>
            
            <div class="grid grid-nogutter">
              <div class="col-6 pr-2">
                <label class="text-sm font-bold text-700 block mb-2">Usuario</label>
                <input pInputText [(ngModel)]="form.usuario" class="w-full p-3 border-round-xl" />
              </div>
              <div class="col-6 pl-2">
                <label class="text-sm font-bold text-700 block mb-2">Teléfono</label>
                <input pInputText [(ngModel)]="form.telefono" class="w-full p-3 border-round-xl" />
              </div>
            </div>

            <div class="field m-0">
               <label class="text-sm font-bold text-700 block mb-2">Correo Electrónico</label>
               <input pInputText [(ngModel)]="form.email" type="email" class="w-full p-3 border-round-xl" />
            </div>

            <div class="field m-0">
               <label class="text-sm font-bold text-700 block mb-2">Dirección</label>
               <input pInputText [(ngModel)]="form.direccion" class="w-full p-3 border-round-xl" />
            </div>
            
            <div class="field m-0">
               <label class="text-sm font-bold text-700 block mb-2">Fecha de Nacimiento</label>
               <p-datepicker [(ngModel)]="form.fechaNacimiento" dateFormat="dd/mm/yy" [showIcon]="true" class="w-full" styleClass="p-inputtext-lg" />
            </div>

            <div class="field m-0">
               <label class="text-sm font-bold text-700 block mb-2">Nueva Contraseña</label>
               <p-password [(ngModel)]="form.password" [feedback]="true" [toggleMask]="true" appendTo="body"
                          styleClass="w-full" [inputStyle]="{width:'100%', padding:'0.75rem'}" 
                          placeholder="Dejar en blanco para no cambiar" />
            </div>

            <div class="flex gap-2 pt-3">
              <p-button label="Guardar" icon="pi pi-check" (onClick)="guardar()" class="flex-1" raised />
              <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="resetForm()" class="flex-1" />
            </div>
          </div>
        </div>
      </div>

      <!-- Projects and Tasks -->
      <div class="col-12 lg:col-7">
        <div class="bg-card border-round-3xl shadow-2 border-1 border-surface-200 overflow-hidden h-full">
           <div class="p-4 bg-surface-50 border-bottom-1 border-surface-100 flex align-items-center justify-content-between">
              <div class="flex align-items-center gap-3">
                 <div class="p-2 bg-primary-100 border-round-lg">
                    <i class="pi pi-ticket text-primary font-bold"></i>
                 </div>
                 <h2 class="text-lg font-bold text-900 m-0">Tickets Asignados</h2>
              </div>
                <p-tag [value]="'' + myTickets().length" severity="secondary" [rounded]="true" />
             </div>
           
           <p-table [value]="myTickets()" [paginator]="true" [rows]="8" styleClass="p-datatable-sm no-border">
             <ng-template #header>
               <tr class="bg-card">
                 <th class="text-xs uppercase text-500 font-bold bg-card py-3">Título</th>
                 <th class="text-xs uppercase text-500 font-bold bg-card py-3 w-10rem">Estado</th>
                 <th class="text-xs uppercase text-500 font-bold bg-card py-3 w-8rem text-center">Fecha</th>
               </tr>
             </ng-template>
             <ng-template #body let-t>
               <tr class="cursor-pointer hover:bg-surface-50 transition-all transition-duration-200 border-none" (click)="irTicket(t)">
                 <td class="font-bold text-900 text-sm py-3">{{ t.titulo }}</td>
                 <td class="py-3">
                   <p-tag [value]="statusLabel(t.status)" 
                          [style]="{'background': statusColor(t.status) + '15', 'color': statusColor(t.status)}"
                          [rounded]="true" class="text-xs" />
                 </td>
                 <td class="text-center py-3">
                   <span class="text-xs font-medium" [class.text-red-500]="t.fechaLimite && isOverdue(t.fechaLimite)">
                      {{ t.fechaLimite ? formatDate(t.fechaLimite) : '—' }}
                   </span>
                 </td>
               </tr>
             </ng-template>
             <ng-template #emptymessage>
               <tr>
                 <td colspan="3" class="text-center py-8">
                   <i class="pi pi-inbox text-4xl text-200 mb-3"></i>
                   <p class="text-500 m-0">No tienes tickets asignados.</p>
                 </td>
               </tr>
             </ng-template>
           </p-table>
        </div>
      </div>
    </div>
  </div>
</div>
`,
  styles: [`
    .max-width-1200 { max-width: 1200px; }
    :host ::ng-deep .no-border .p-datatable-tbody > tr > td { border: none !important; }
    :host ::ng-deep .p-datepicker { width: 100%; border-radius: 12px; }
    :host ::ng-deep .p-password-input { border-radius: 12px; }
    .avatar-container { transition: transform 0.3s ease; }
    .bg-card:hover .avatar-container { transform: scale(1.05); }
  `]
})
export class ProfileComponent implements OnInit {
  user = computed(() => this.ps.currentUser());

  form = {
    nombreCompleto: '', usuario: '', email: '', telefono: '',
    direccion: '', fechaNacimiento: null as Date | null, password: ''
  };

  myTickets = computed(() => {
    const uid = this.ps.currentUser()?.id;
    return this.ps.tickets().filter(t => t.asignadoA === uid);
  });

  ticketSummary = computed(() => {
    const tickets = this.myTickets();
    return [
      { status: 'pendiente', label: 'Pendiente', color: '#f59e0b', count: tickets.filter(t => t.status === 'pendiente').length },
      { status: 'en_progreso', label: 'En Progreso', color: '#3b82f6', count: tickets.filter(t => t.status === 'en_progreso').length },
      { status: 'hecho', label: 'Hecho', color: '#22c55e', count: tickets.filter(t => t.status === 'hecho').length },
    ];
  });

  constructor(private ps: PermissionService, private router: Router,
    private msg: MessageService, private confirm: ConfirmationService) { }

  ngOnInit() { this.resetForm(); }

  resetForm() {
    const u = this.user();
    if (!u) return;
    this.form = {
      nombreCompleto: u.nombreCompleto,
      usuario: u.usuario,
      email: u.email,
      telefono: u.telefono,
      direccion: u.direccion,
      fechaNacimiento: u.fechaNacimiento ? new Date(u.fechaNacimiento) : null,
      password: '',
    };
  }

  guardar() {
    const uid = this.user()!.id;
    const changes: any = {
      nombreCompleto: this.form.nombreCompleto,
      usuario: this.form.usuario,
      email: this.form.email,
      telefono: this.form.telefono,
      direccion: this.form.direccion,
      fechaNacimiento: this.form.fechaNacimiento?.toISOString() ?? '',
    };
    if (this.form.password) changes.password = this.form.password;
    this.ps.updateUser(uid, changes);
    this.msg.add({ severity: 'success', summary: 'Perfil actualizado', life: 2500 });
    this.form.password = '';
  }

  statusLabel(s: string) { return STATUS_LABELS[s] ?? s; }
  statusColor(s: string) { return STATUS_COLORS[s] ?? '#9ca3af'; }
  getPrioColor(p: TicketPriority) { return PRIORITY_MAP[p]?.color ?? '#9ca3af'; }
  getGroupName(gid: string) { return this.ps.groups().find(g => g.id === gid)?.nombre ?? '—'; }
  formatDate(d: string) { return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' }); }
  isOverdue(d: string) { return new Date(d) < new Date(); }
  irTicket(t: Ticket) { this.router.navigate(['/home/group', t.groupId, 'ticket', t.id]); }
}
