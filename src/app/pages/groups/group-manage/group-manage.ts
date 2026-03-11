import { Component, computed, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { InputTextModule } from 'primeng/inputtext';
import { TableModule } from 'primeng/table';
import { AvatarModule } from 'primeng/avatar';
import { TagModule } from 'primeng/tag';
import { DialogModule } from 'primeng/dialog';
import { ToastModule } from 'primeng/toast';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { DividerModule } from 'primeng/divider';
import { ColorPickerModule } from 'primeng/colorpicker';
import { MessageService, ConfirmationService } from 'primeng/api';
import { PermissionService } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

@Component({
  selector: 'app-group-manage',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, InputTextModule, TableModule, AvatarModule,
    TagModule, DialogModule, ToastModule, ConfirmDialogModule,
    DividerModule, ColorPickerModule, HasPermissionDirective
  ],
  providers: [MessageService, ConfirmationService],
  template: `
<p-toast />
<p-confirmdialog />

<div class="h-screen flex flex-column bg-surface-50 overflow-hidden">
  <!-- Header -->
  <div class="flex align-items-center justify-content-between px-4 py-3 bg-card border-bottom-1 border-surface-200 shadow-1 z-1">
    <div class="flex align-items-center gap-3">
      <p-button icon="pi pi-arrow-left" [text]="true" severity="secondary" 
                (onClick)="router.navigate(['/home/group', groupId])" />
      <div class="flex align-items-center gap-3">
        <div class="p-2 border-round-lg shadow-sm" [style.background]="group()?.color + '20'">
           <i class="pi pi-cog font-bold text-xl" [style.color]="group()?.color"></i>
        </div>
        <div>
          <h1 class="text-xl font-extrabold text-900 m-0">Gestión del Grupo</h1>
          <p class="text-xs font-bold m-0 uppercase tracking-widest" [style.color]="group()?.color">
            {{ group()?.nombre }}
          </p>
        </div>
      </div>
    </div>
  </div>

  <!-- Content -->
  <div class="flex-1 overflow-y-auto p-4 md:p-6 lg:p-7">
    <div class="max-width-1100 mx-auto">
      <div class="grid">
        <!-- Configuration Side -->
        <div class="col-12 lg:col-4">
          <div class="flex flex-column gap-4">
            <div class="bg-card p-5 border-round-3xl shadow-2 border-1 border-surface-200" *hasPermission="['group:edit']">
              <h2 class="text-lg font-bold text-900 m-0 mb-4 flex align-items-center gap-2">
                <i class="pi pi-sliders-h text-primary"></i> Configuración
              </h2>
              
              <div class="flex flex-column gap-4">
                <div class="field m-0">
                  <label class="text-xs font-black text-500 uppercase tracking-widest block mb-2">Nombre del Grupo</label>
                  <input pInputText [(ngModel)]="editNombre" class="w-full p-3 border-round-xl" />
                </div>
                
                <div class="field m-0">
                  <label class="text-xs font-black text-500 uppercase tracking-widest block mb-2">Descripción</label>
                  <input pInputText [(ngModel)]="editDesc" class="w-full p-3 border-round-xl" />
                </div>

                <div class="field m-0">
                  <label class="text-xs font-black text-500 uppercase tracking-widest block mb-2">Modelo LLM</label>
                  <input pInputText [(ngModel)]="editLLM" placeholder="Ej. GPT-4o, Claude 3.5..." class="w-full p-3 border-round-xl" />
                </div>

                <div class="flex align-items-center justify-content-between p-3 bg-surface-50 border-round-2xl border-1 border-surface-100">
                  <span class="text-sm font-bold text-700">Color Distintivo</span>
                  <p-colorpicker [(ngModel)]="editColor" format="hex" />
                </div>

                <p-button label="Guardar Cambios" icon="pi pi-check" (onClick)="saveConfig()" raised />
              </div>
            </div>

            <!-- Danger Zone -->
            <div class="bg-red-50 p-5 border-round-3xl border-1 border-red-100 shadow-sm" *hasPermission="'group:delete'">
              <h3 class="text-red-600 text-sm font-black uppercase tracking-widest m-0 mb-2">Zona de Peligro</h3>
              <p class="text-xs text-red-400 m-0 mb-4 font-medium leading-relaxed">
                Eliminar el grupo borrará todos los tickets, historial y configuraciones de forma permanente.
              </p>
              <p-button label="Eliminar Grupo" icon="pi pi-trash" severity="danger"
                        [outlined]="true" (onClick)="eliminarGrupo()" class="w-full" />
            </div>
          </div>
        </div>

        <!-- Members Table -->
        <div class="col-12 lg:col-8">
          <div class="bg-card border-round-3xl shadow-2 border-1 border-surface-200 overflow-hidden">
            <div class="p-4 bg-surface-50 border-bottom-1 border-surface-100 flex align-items-center justify-content-between">
              <div class="flex align-items-center gap-3">
                <div class="p-2 bg-primary-100 border-round-lg text-primary">
                  <i class="pi pi-users font-bold"></i>
                </div>
                <h2 class="text-lg font-bold text-900 m-0">Miembros</h2>
              </div>
              <div class="flex align-items-center gap-3">
                 <p-tag [value]="members().length + ' miembros'" severity="secondary" [rounded]="true" />
                 <p-button *hasPermission="'group:add_member'" label="Añadir" icon="pi pi-user-plus"
                           size="small" (onClick)="showAdd = true" raised />
              </div>
            </div>

            <p-table [value]="members()" styleClass="p-datatable-sm no-border">
              <ng-template #header>
                <tr class="bg-card">
                  <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest">Miembro</th>
                  <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest">Email</th>
                  <th class="py-3 px-4 text-xs font-bold text-500 uppercase tracking-widest w-6rem text-center">Acción</th>
                </tr>
              </ng-template>
              <ng-template #body let-u>
                <tr class="hover:bg-surface-50 transition-all transition-duration-200">
                  <td class="py-3 px-4">
                    <div class="flex align-items-center gap-3">
                      <p-avatar [label]="u.nombreCompleto.charAt(0)" shape="circle" size="normal"
                                [style]="{'background': group()?.color + '20', 'color': group()?.color}"
                                class="font-bold border-1 border-surface-100 shadow-sm" />
                      <div class="flex flex-column">
                        <span class="text-sm font-bold text-900">{{ u.nombreCompleto }}</span>
                        <span class="text-xs text-500 font-medium tracking-tight">@{{ u.usuario }}</span>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-4 text-sm text-600 font-medium">
                    {{ u.email }}
                  </td>
                  <td class="py-3 px-4 text-center">
                    <p-button *hasPermission="'group:remove_member'"
                              icon="pi pi-user-minus" [text]="true" severity="danger" size="small"
                              (onClick)="removeMember(u)" pTooltip="Remover"
                              [disabled]="u.id === currentUser()?.id" />
                  </td>
                </tr>
              </ng-template>
              <ng-template #emptymessage>
                <tr>
                   <td colspan="3" class="text-center py-8">
                     <i class="pi pi-inbox text-4xl text-200 mb-3"></i>
                     <p class="text-500 m-0">No hay miembros registrados.</p>
                   </td>
                </tr>
              </ng-template>
            </p-table>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<!-- Dialog añadir miembro -->
<p-dialog header="Invitar Miembro" [(visible)]="showAdd" [modal]="true" [style]="{width: '400px'}"
          [draggable]="false" [resizable]="false" styleClass="border-round-2xl overflow-hidden p-fluid">
  <div class="flex flex-column gap-4 pt-4">
    <div class="field m-0 text-center">
       <div class="inline-flex p-4 bg-primary-50 border-round-circle mb-3">
          <i class="pi pi-envelope text-primary text-3xl"></i>
       </div>
       <p class="text-sm text-600 line-height-3 m-0">Ingresa el correo electrónico del usuario para invitarlo a colaborar en este grupo.</p>
    </div>

    <div class="field m-0">
      <label class="text-xs font-black text-500 uppercase tracking-widest block mb-2">Correo Electrónico</label>
      <input pInputText [(ngModel)]="addEmail" placeholder="usuario@empresa.com" type="email" class="p-3 border-round-xl" />
    </div>

    @if (addMsg) {
       <div class="p-3 border-round-xl text-xs font-bold text-center" 
            [style.background]="addOk ? '#22c55e15' : '#ef444415'"
            [style.color]="addOk ? '#22c55e' : '#ef4444'">
          {{ addMsg }}
       </div>
    }
  </div>
  <ng-template #footer>
    <div class="flex gap-2 pt-2">
      <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="showAdd = false; addMsg = ''" class="flex-1" />
      <p-button label="Enviar Invitación" icon="pi pi-paper-plane" (onClick)="addMember()" raised class="flex-1" />
    </div>
  </ng-template>
</p-dialog>
`,
  styles: [`
    .max-width-1100 { max-width: 1100px; }
    :host ::ng-deep .no-border .p-datatable-tbody > tr > td { border: none !important; }
    :host ::ng-deep .p-dialog-header { padding: 1.5rem !important; border: none !important; }
    :host ::ng-deep .p-dialog-content { padding: 0 1.5rem 1.5rem 1.5rem !important; }
    :host ::ng-deep .p-dialog-footer { padding: 0 1.5rem 1.5rem 1.5rem !important; border: none !important; }
    :host ::ng-deep .p-colorpicker-preview { border-radius: 8px; width: 32px; height: 32px; border: 2px solid #fff; box-shadow: 0 0 0 1px #e2e8f0; }
  `]
})
export class GroupManageComponent implements OnInit {
  groupId = '';
  showAdd = false;
  addEmail = '';
  addMsg = '';
  addOk = false;

  editNombre = '';
  editDesc = '';
  editLLM = '';
  editColor = '';

  group = computed(() => this.ps.groups().find(g => g.id === this.groupId) ?? null);
  members = computed(() => this.ps.groupMembers(this.groupId));
  currentUser = computed(() => this.ps.currentUser());

  constructor(private route: ActivatedRoute, public router: Router,
    private ps: PermissionService, private msg: MessageService,
    private confirm: ConfirmationService) { }

  ngOnInit() {
    this.groupId = this.route.snapshot.paramMap.get('id') ?? '';
    this.ps.setCurrentGroup(this.groupId);
    const g = this.group();
    if (g) {
      this.editNombre = g.nombre;
      this.editDesc = g.descripcion ?? '';
      this.editLLM = g.llmModel;
      this.editColor = g.color.replace('#', '');
    }
  }

  saveConfig() {
    this.ps.updateGroup(this.groupId, {
      nombre: this.editNombre,
      descripcion: this.editDesc,
      llmModel: this.editLLM,
      color: '#' + this.editColor,
    });
    this.msg.add({ severity: 'success', summary: 'Grupo actualizado', life: 2500 });
  }

  addMember() {
    const user = this.ps.users().find(u => u.email === this.addEmail.trim());
    if (!user) { this.addMsg = 'Usuario no encontrado.'; this.addOk = false; return; }
    if (this.group()?.memberIds.includes(user.id)) {
      this.addMsg = 'Ya es miembro del grupo.'; this.addOk = false; return;
    }
    this.ps.addMemberToGroup(this.groupId, user.id);
    this.addMsg = `${user.nombreCompleto} añadido correctamente.`;
    this.addOk = true;
    this.addEmail = '';
  }

  removeMember(u: any) {
    this.confirm.confirm({
      message: `¿Remover a ${u.nombreCompleto} del grupo?`,
      header: 'Confirmar',
      icon: 'pi pi-user-minus',
      accept: () => {
        this.ps.removeMemberFromGroup(this.groupId, u.id);
        this.msg.add({ severity: 'success', summary: 'Miembro removido', life: 2500 });
      }
    });
  }

  eliminarGrupo() {
    this.confirm.confirm({
      message: `¿Eliminar el grupo "${this.group()?.nombre}" permanentemente?`,
      header: 'Eliminar grupo',
      icon: 'pi pi-trash',
      acceptButtonStyleClass: 'p-button-danger',
      accept: () => {
        this.ps.deleteGroup(this.groupId);
        this.router.navigate(['/home']);
        this.msg.add({ severity: 'success', summary: 'Grupo eliminado', life: 2500 });
      }
    });
  }
}
