import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { TableModule } from 'primeng/table';
import { InputTextModule } from 'primeng/inputtext';
import { AvatarModule } from 'primeng/avatar';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { PasswordModule } from 'primeng/password';
import { CheckboxModule } from 'primeng/checkbox';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DividerModule } from 'primeng/divider';
import { PanelModule } from 'primeng/panel';
import { BadgeModule } from 'primeng/badge';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PermissionService, AppUser, Permission, ALL_PERMISSIONS } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

// Group permissions for display
const PERM_GROUPS = [
  { label: 'Tickets', icon: 'pi-ticket', perms: ALL_PERMISSIONS.filter(p => p.startsWith('ticket:')) },
  { label: 'Grupos', icon: 'pi-users', perms: ALL_PERMISSIONS.filter(p => p.startsWith('group:')) },
  { label: 'Usuarios', icon: 'pi-user', perms: ALL_PERMISSIONS.filter(p => p.startsWith('user:')) },
];

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, TableModule, InputTextModule, AvatarModule, TagModule,
    DialogModule, PasswordModule, CheckboxModule, ToastModule,
    ConfirmDialogModule, DividerModule, PanelModule, BadgeModule,
    HasPermissionDirective
  ],
  providers: [MessageService, ConfirmationService],
  template: `
<p-toast />
<p-confirmdialog />

<div class="h-screen flex flex-column bg-surface-50 overflow-hidden" *hasPermission="'user:manage_permissions'; else noPerm">
  <!-- Header & Toolbar -->
  <div class="flex align-items-center justify-content-between px-4 py-3 bg-card border-bottom-1 border-surface-200 shadow-1 z-1">
    <div class="flex align-items-center gap-3">
      <div class="p-2 bg-primary-100 border-round-lg">
         <i class="pi pi-shield text-primary font-bold text-xl"></i>
      </div>
      <div>
        <h1 class="text-xl font-extrabold text-900 m-0">Gestión de Usuarios</h1>
        <p class="text-xs text-500 m-0 font-medium uppercase tracking-wider">Control de acceso y administración de personal</p>
      </div>
    </div>
    
    <div class="flex align-items-center gap-3">
      <div class="relative">
         <i class="pi pi-search absolute left-0 top-50 transform -translate-y-50 ml-3 text-400"></i>
         <input pInputText [(ngModel)]="search" placeholder="Buscar por nombre, email o usuario..." 
                class="pl-5 w-15rem md:w-20rem p-inputtext-sm border-round-xl bg-surface-50 border-1 border-surface-200" />
      </div>
      <p-button *hasPermission="'user:create'" label="Nuevo Usuario" icon="pi pi-user-plus"
                (onClick)="openCreate()" raised />
    </div>
  </div>

  <!-- Table Content -->
  <div class="flex-1 overflow-y-auto p-4 md:p-5">
    <div class="bg-card border-round-2xl shadow-2 border-1 border-surface-200 overflow-hidden">
      <p-table [value]="filtered()" [paginator]="true" [rows]="10" 
               [rowsPerPageOptions]="[10,20,50]"
               styleClass="p-datatable-sm no-border"
               [rowHover]="true">
        <ng-template #header>
          <tr class="bg-surface-50 border-bottom-1 border-surface-100">
            <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest">Usuario</th>
            <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest">Contacto</th>
            <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest w-10rem text-center">Permisos</th>
            <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest w-15rem">Grupos</th>
            <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest w-8rem text-center">Acciones</th>
          </tr>
        </ng-template>
        <ng-template #body let-u>
          <tr class="hover:bg-surface-50 transition-all transition-duration-200 border-bottom-1 border-surface-50">
            <td class="py-3 px-4">
              <div class="flex align-items-center gap-3">
                <p-avatar [label]="u.nombreCompleto.charAt(0)" shape="circle" size="normal"
                          class="bg-primary-100 text-primary-700 font-bold border-1 border-primary-200 shadow-sm" />
                <div class="flex flex-column">
                  <span class="text-sm font-bold text-900">{{ u.nombreCompleto }}</span>
                  <span class="text-xs text-500 font-medium">@{{ u.usuario }}</span>
                </div>
              </div>
            </td>
            <td class="py-3 px-4">
               <span class="text-sm text-700">{{ u.email }}</span>
            </td>
            <td class="py-3 px-4 text-center">
              <p-tag [value]="u.permissions.length + ' / ' + totalPerms" 
                     severity="secondary" [rounded]="true" class="text-xs font-mono" />
            </td>
            <td class="py-3 px-4">
              <span class="text-xs text-600 font-medium line-clamp-1">{{ getUserGroups(u.id) }}</span>
            </td>
            <td class="py-3 px-4">
              <div class="flex justify-content-center gap-1">
                <p-button icon="pi pi-pencil" [text]="true" size="small"
                          (onClick)="openEdit(u)" pTooltip="Editar" tooltipPosition="bottom" />
                <p-button icon="pi pi-key" [text]="true" severity="warn" size="small"
                          (onClick)="openPerms(u)" pTooltip="Permisos" tooltipPosition="bottom" />
                <p-button *hasPermission="'user:delete'" icon="pi pi-trash" [text]="true"
                          severity="danger" size="small"
                          (onClick)="deleteUser(u)" pTooltip="Eliminar" tooltipPosition="bottom"
                          [disabled]="u.id === currentUser()?.id" />
              </div>
            </td>
          </tr>
        </ng-template>
        <ng-template #emptymessage>
           <tr>
              <td colspan="5" class="text-center py-8">
                 <i class="pi pi-users text-4xl text-200 mb-3"></i>
                 <p class="text-500 m-0 font-medium">No se encontraron usuarios que coincidan con la búsqueda.</p>
              </td>
           </tr>
        </ng-template>
      </p-table>
    </div>
  </div>
</div>

<ng-template #noPerm>
  <div class="h-screen flex flex-column align-items-center justify-content-center bg-surface-50">
    <div class="text-center p-6 bg-card border-round-3xl shadow-3 border-1 border-surface-200">
       <i class="pi pi-lock text-6xl text-red-100 mb-4"></i>
       <h2 class="text-2xl font-bold text-900 m-0 mb-2">Acceso Restringido</h2>
       <p class="text-500 mb-5">No tienes permisos administrativos para gestionar usuarios.</p>
       <p-button label="Volver al Inicio" icon="pi pi-home" (onClick)="router.navigate(['/home'])" text />
    </div>
  </div>
</ng-template>

<!-- Dialog crear/editar usuario -->
<p-dialog [header]="editMode ? 'Editar Perfil de Usuario' : 'Registrar Nuevo Usuario'" [(visible)]="showForm"
          [modal]="true" [style]="{width: '500px'}" [draggable]="false" [resizable]="false"
          styleClass="p-fluid border-round-2xl">
  <div class="flex flex-column gap-4 pt-4">
    <div class="field m-0">
      <label class="text-sm font-bold text-700 block mb-2">Nombre Completo *</label>
      <input pInputText [(ngModel)]="form.nombreCompleto" placeholder="Ej. Juan Pérez" />
    </div>
    
    <div class="grid grid-nogutter">
      <div class="col-6 pr-2">
        <label class="text-sm font-bold text-700 block mb-2">Nombre de Usuario *</label>
        <input pInputText [(ngModel)]="form.usuario" placeholder="juanp" />
      </div>
      <div class="col-6 pl-2">
        <label class="text-sm font-bold text-700 block mb-2">Correo Electrónico *</label>
        <input pInputText [(ngModel)]="form.email" type="email" placeholder="email@ejemplo.com" />
      </div>
    </div>

    <div class="field m-0">
      <label class="text-sm font-bold text-700 block mb-2">{{ editMode ? 'Actualizar Contraseña (Opcional)' : 'Contraseña de Acceso *' }}</label>
      <p-password [(ngModel)]="form.password" [feedback]="!editMode" [toggleMask]="true" appendTo="body"
                  [placeholder]="editMode ? 'Dejar vacío para mantener actual' : 'Mínimo 6 caracteres'"
                  [inputStyle]="{width:'100%', padding:'0.75rem'}" />
    </div>

    <div class="grid grid-nogutter">
      <div class="col-6 pr-2">
        <label class="text-sm font-bold text-700 block mb-2">Teléfono</label>
        <input pInputText [(ngModel)]="form.telefono" placeholder="+123 456 789" />
      </div>
      <div class="col-6 pl-2">
        <label class="text-sm font-bold text-700 block mb-2">F. de Nacimiento</label>
        <input pInputText [(ngModel)]="form.fechaNacimiento" type="date" class="p-inputtext" />
      </div>
    </div>

    <div class="field m-0">
      <label class="text-sm font-bold text-700 block mb-2">Dirección de Contacto</label>
      <input pInputText [(ngModel)]="form.direccion" placeholder="Calle, Ciudad, Código Postal" />
    </div>

    @if (formMsg) {
       <div class="p-3 border-round-lg text-sm font-bold text-center" 
            [style.background]="formOk ? '#22c55e15' : '#ef444415'"
            [style.color]="formOk ? '#22c55e' : '#ef4444'">
          {{ formMsg }}
       </div>
    }
  </div>
  <ng-template #footer>
    <div class="flex gap-2 pt-3">
       <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="showForm = false" class="flex-1" />
       <p-button [label]="editMode ? 'Guardar Cambios' : 'Crear Usuario'" icon="pi pi-check" 
                 (onClick)="saveUser()" raised class="flex-1" />
    </div>
  </ng-template>
</p-dialog>

<!-- Dialog permisos -->
<p-dialog header="Privilegios de Acceso" [(visible)]="showPerms" [modal]="true" 
          [style]="{width: '550px'}" [draggable]="false" [resizable]="false"
          styleClass="border-round-2xl overflow-hidden">
  @if (selectedUser) {
    <div class="pt-3">
      <div class="flex align-items-center gap-3 mb-4 p-3 bg-surface-50 border-round-2xl border-1 border-surface-100">
        <p-avatar [label]="selectedUser.nombreCompleto.charAt(0)" shape="circle" size="large"
                  class="bg-primary text-white border-2 border-white shadow-2" />
        <div class="flex flex-column gap-1">
          <strong class="text-900">{{ selectedUser.nombreCompleto }}</strong>
          <span class="text-xs text-500 font-bold uppercase tracking-wider">@{{ selectedUser.usuario }}</span>
        </div>
        <div class="ml-auto flex gap-2">
          <p-button icon="pi pi-check-square" size="small" [text]="true" (onClick)="toggleAll(true)" pTooltip="Todo" />
          <p-button icon="pi pi-stop" size="small" [text]="true" severity="secondary" (onClick)="toggleAll(false)" pTooltip="Ninguno" />
        </div>
      </div>

      <div class="overflow-y-auto max-h-30rem px-2 flex flex-column gap-4 pb-4">
        @for (pg of permGroups; track pg.label) {
          <div class="flex flex-column gap-3">
            <div class="flex align-items-center gap-2 px-1 border-bottom-1 border-surface-100 pb-2">
              <i [class]="'pi ' + pg.icon + ' text-primary font-bold text-sm'"></i>
              <span class="text-xs font-black uppercase text-700 tracking-widest">{{ pg.label }}</span>
            </div>
            <div class="grid grid-nogutter gap-3 px-2">
              @for (p of pg.perms; track p) {
                <div class="col-12 md:col-6 flex align-items-center gap-2 hover:bg-surface-50 p-2 border-round-lg transition-colors transition-duration-150">
                  <p-checkbox [binary]="true" [(ngModel)]="tempPerms[p]" [inputId]="p" />
                  <label [for]="p" class="text-xs font-mono text-600 cursor-pointer select-none">{{ p }}</label>
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  }
  <ng-template #footer>
    <div class="p-3 border-top-1 border-surface-100 flex gap-2">
       <p-button label="Descartar" [text]="true" severity="secondary" (onClick)="showPerms = false" class="flex-1" />
       <p-button label="Actualizar Permisos" icon="pi pi-shield" (onClick)="savePerms()" raised class="flex-1" />
    </div>
  </ng-template>
</p-dialog>
`,
  styles: [`
    :host ::ng-deep .no-border .p-datatable-tbody > tr > td { border: none !important; }
    :host ::ng-deep .p-dialog-header { padding: 1.5rem !important; }
    :host ::ng-deep .p-dialog-content { padding: 0 1.5rem 1.5rem 1.5rem !important; }
    :host ::ng-deep .p-dialog-footer { padding: 0 1.5rem 1.5rem 1.5rem !important; border: none !important; }
    .line-clamp-1 {
      display: -webkit-box;
      -webkit-line-clamp: 1;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class UserManagementComponent {
  search = '';
  showForm = false;
  showPerms = false;
  editMode = false;
  editId = '';
  formMsg = '';
  formOk = false;
  selectedUser: AppUser | null = null;
  tempPerms: Record<string, boolean> = {};
  permGroups = PERM_GROUPS;
  totalPerms = ALL_PERMISSIONS.length;

  form = {
    nombreCompleto: '', usuario: '', email: '', password: '',
    telefono: '', direccion: '', fechaNacimiento: ''
  };

  currentUser = computed(() => this.ps.currentUser());

  filtered = computed(() => {
    const s = this.search.toLowerCase();
    return this.ps.users().filter(u =>
      !s || u.nombreCompleto.toLowerCase().includes(s)
      || u.email.toLowerCase().includes(s)
      || u.usuario.toLowerCase().includes(s)
    );
  });

  constructor(private ps: PermissionService, private msg: MessageService,
    private confirm: ConfirmationService, public router: Router) { }

  getUserGroups(uid: string) {
    return this.ps.groups().filter(g => g.memberIds.includes(uid)).map(g => g.nombre).join(', ') || '—';
  }

  openCreate() {
    this.editMode = false;
    this.editId = '';
    this.form = { nombreCompleto: '', usuario: '', email: '', password: '', telefono: '', direccion: '', fechaNacimiento: '' };
    this.formMsg = '';
    this.showForm = true;
  }

  openEdit(u: AppUser) {
    this.editMode = true;
    this.editId = u.id;
    this.form = {
      nombreCompleto: u.nombreCompleto,
      usuario: u.usuario,
      email: u.email,
      password: '',
      telefono: u.telefono,
      direccion: u.direccion,
      fechaNacimiento: u.fechaNacimiento,
    };
    this.formMsg = '';
    this.showForm = true;
  }

  saveUser() {
    if (!this.form.nombreCompleto || !this.form.usuario || !this.form.email) {
      this.formMsg = 'Nombre, usuario y email son obligatorios.'; this.formOk = false; return;
    }
    if (this.editMode) {
      const changes: any = { ...this.form };
      if (!changes.password) delete changes.password;
      this.ps.updateUser(this.editId, changes);
      this.msg.add({ severity: 'success', summary: 'Usuario actualizado', life: 2500 });
      this.showForm = false;
    } else {
      if (!this.form.password) { this.formMsg = 'La contraseña es obligatoria.'; this.formOk = false; return; }
      const result = this.ps.createUser({
        email: this.form.email,
        password: this.form.password,
        usuario: this.form.usuario,
        nombreCompleto: this.form.nombreCompleto,
        direccion: this.form.direccion,
        telefono: this.form.telefono,
        fechaNacimiento: this.form.fechaNacimiento,
        permissions: [],
      });
      if (result.ok) {
        this.msg.add({ severity: 'success', summary: 'Usuario creado', life: 2500 });
        this.showForm = false;
      } else {
        this.formMsg = result.msg; this.formOk = false;
      }
    }
  }

  openPerms(u: AppUser) {
    this.selectedUser = u;
    this.tempPerms = {};
    ALL_PERMISSIONS.forEach(p => { this.tempPerms[p] = u.permissions.includes(p); });
    this.showPerms = true;
  }

  toggleAll(val: boolean) {
    ALL_PERMISSIONS.forEach(p => { this.tempPerms[p] = val; });
  }

  savePerms() {
    if (!this.selectedUser) return;
    const perms = ALL_PERMISSIONS.filter(p => this.tempPerms[p]) as Permission[];
    this.ps.updateUser(this.selectedUser.id, { permissions: perms });
    this.msg.add({ severity: 'success', summary: 'Permisos actualizados', life: 2500 });
    this.showPerms = false;
  }

  deleteUser(u: AppUser) {
    this.confirm.confirm({
      message: `¿Eliminar al usuario ${u.nombreCompleto}?`,
      header: 'Eliminar usuario',
      icon: 'pi pi-trash',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.ps.deleteUser(u.id);
        this.msg.add({ severity: 'success', summary: 'Usuario eliminado', life: 2500 });
      }
    });
  }
}
