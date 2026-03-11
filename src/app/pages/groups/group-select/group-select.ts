import { Component, computed } from '@angular/core';
import { Router } from '@angular/router';
import { CommonModule } from '@angular/common';
import { ButtonModule } from 'primeng/button';
import { CardModule } from 'primeng/card';
import { TagModule } from 'primeng/tag';
import { BadgeModule } from 'primeng/badge';
import { AvatarModule } from 'primeng/avatar';
import { DialogModule } from 'primeng/dialog';
import { InputTextModule } from 'primeng/inputtext';
import { ColorPickerModule } from 'primeng/colorpicker';
import { FormsModule } from '@angular/forms';
import { ToastModule } from 'primeng/toast';
import { DividerModule } from 'primeng/divider';
import { MessageService } from 'primeng/api';
import { PermissionService, Group } from '../../../services/permission.service';
import { HasPermissionDirective } from '../../../directives/has-permission.directive';

@Component({
  selector: 'app-group-select',
  standalone: true,
  imports: [
    CommonModule, FormsModule,
    ButtonModule, CardModule, TagModule, BadgeModule, AvatarModule,
    DialogModule, InputTextModule, ColorPickerModule, ToastModule,
    DividerModule,
    HasPermissionDirective
  ],
  providers: [MessageService],
  template: `
<p-toast />
<div class="p-4 md:p-6 lg:p-8 max-w-screen-xl mx-auto">
  <!-- Header row -->
  <div class="flex flex-column md:flex-row md:align-items-center justify-content-between mb-6 gap-3">
    <div>
      <h1 class="text-4xl font-black text-900 m-0 tracking-tight">Mis <span class="text-primary">Proyectos</span></h1>
      <p class="text-600 text-lg mt-2 font-medium">Gestiona y colabora en tus espacios de trabajo</p>
    </div>
    <p-button *hasPermission="'group:create'" label="Nuevo Proyecto" icon="pi pi-plus" 
              (onClick)="showCreate = true" severity="primary" raised size="large" />
  </div>

  <div class="grid">
    @for (g of myGroups(); track g.id) {
      <div class="col-12 sm:col-6 lg:col-4 p-3">
        <div class="group-card h-full p-4 border-round-2xl bg-card shadow-1 border-1 border-surface-200 cursor-pointer transition-all transition-duration-300 hover:shadow-4 hover:-translate-y-1 relative overflow-hidden flex flex-column" 
             (click)="selectGroup(g)">
          
          <!-- Colored top accent -->
          <div class="absolute top-0 left-0 w-full h-1" [style.backgroundColor]="g.color"></div>
          
          <div class="flex align-items-center gap-3 mb-4">
            <div class="w-4rem h-4rem border-round-xl flex align-items-center justify-content-center text-white text-2xl font-bold shadow-2 flex-shrink-0"
                 [style.backgroundColor]="g.color">
              {{ g.nombre.charAt(0) }}
            </div>
            <div class="flex flex-column overflow-hidden">
               <span class="text-xl font-bold text-900 line-height-2 truncate">{{ g.nombre }}</span>
               <p-tag [value]="g.llmModel" severity="secondary" [rounded]="true" class="mt-1 w-fit" />
            </div>
          </div>
          
          <p class="text-600 text-sm line-height-3 mb-4 line-clamp-2 flex-1 m-0">
             {{ g.descripcion || 'Sin descripción disponible para este proyecto.' }}
          </p>
          
          <p-divider styleClass="my-3" />
          
          <div class="flex align-items-center justify-content-between">
             <div class="flex align-items-center gap-2">
                <i class="pi pi-users text-400"></i>
                <span class="text-xs font-bold text-500 uppercase">{{ g.memberIds.length }} Miembros</span>
             </div>
             <i class="pi pi-arrow-right text-primary font-bold"></i>
          </div>
        </div>
      </div>
    }

    @if (myGroups().length === 0) {
      <div class="col-12 flex flex-column align-items-center justify-content-center py-8">
        <div class="w-8rem h-8rem border-round-circle bg-surface-100 flex align-items-center justify-content-center mb-4">
           <i class="pi pi-folder-open text-6xl text-300"></i>
        </div>
        <h3 class="text-2xl font-bold text-900 m-0">No hay proyectos todavía</h3>
        <p class="text-600 mt-2">Crea tu primer proyecto para empezar a gestionar tickets.</p>
        <p-button *hasPermission="'group:create'" label="Empezar ahora" icon="pi pi-plus" 
                  (onClick)="showCreate = true" class="mt-4" />
      </div>
    }
  </div>
</div>

<!-- Dialog crear grupo -->
<p-dialog header="Crear Nuevo Proyecto" [(visible)]="showCreate" [modal]="true" 
          [style]="{width: '450px'}" [draggable]="false" [resizable]="false"
          styleClass="p-fluid border-round-2xl">
  <div class="flex flex-column gap-4 pt-3">
    <div class="field">
      <label for="name" class="font-bold text-sm text-700 block mb-2">Nombre del Proyecto</label>
      <input pInputText id="name" [(ngModel)]="newGroup.nombre" placeholder="Ej. Nexus ERP Redesign" class="p-3" />
    </div>
    
    <div class="field">
      <label for="desc" class="font-bold text-sm text-700 block mb-2">Descripción</label>
      <textarea pInputTextarea id="desc" [(ngModel)]="newGroup.descripcion" rows="3" placeholder="Describe brevemente el objetivo..." class="p-3"></textarea>
    </div>
    
    <div class="grid">
      <div class="col-8">
        <label for="model" class="font-bold text-sm text-700 block mb-2">Modelo de IA</label>
        <input pInputText id="model" [(ngModel)]="newGroup.llmModel" placeholder="Ej. GPT-4o" class="p-3" />
      </div>
      <div class="col-4">
        <label class="font-bold text-sm text-700 block mb-2">Color</label>
        <div class="flex align-items-center gap-2 h-3rem px-3 border-1 border-surface-300 border-round">
           <p-colorpicker [(ngModel)]="newGroup.color" format="hex" />
           <span class="text-xs font-mono text-600">#{{ newGroup.color }}</span>
        </div>
      </div>
    </div>
  </div>
  
  <ng-template pTemplate="footer">
    <div class="flex gap-2 pt-2">
      <p-button label="Cancelar" [text]="true" severity="secondary" (onClick)="showCreate = false" class="flex-1" />
      <p-button label="Crear Proyecto" icon="pi pi-check" (onClick)="crearGrupo()" severity="primary" class="flex-1" />
    </div>
  </ng-template>
</p-dialog>
  `,
  styles: [`
    .group-select-container { padding: 2rem; max-width: 1100px; margin: 0 auto; }
    .header-row { display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:2rem; }
    .page-title { font-size:1.75rem; font-weight:800; color:#0c1a2e; margin:0; }
    .page-sub { color:#6b7280; margin:.25rem 0 0; }
    .groups-grid { display:grid; grid-template-columns:repeat(auto-fill, minmax(280px,1fr)); gap:1.25rem; }
    .group-card { background:#fff; border:1px solid #e5e7eb; border-radius:16px; padding:1.5rem; cursor:pointer; transition:all .25s; position:relative; overflow:hidden; }
    .group-card::before { content:''; position:absolute; top:0; left:0; right:0; height:4px; background:var(--gc); }
    .group-card:hover { transform:translateY(-3px); box-shadow:0 8px 30px rgba(0,0,0,.1); border-color:var(--gc); }
    .gc-top { display:flex; align-items:center; gap:.85rem; margin-bottom:1rem; }
    .gc-avatar { width:44px; height:44px; border-radius:12px; display:flex; align-items:center; justify-content:center; font-size:1.2rem; font-weight:800; color:#fff; flex-shrink:0; }
    .gc-info { display:flex; flex-direction:column; }
    .gc-name { font-weight:700; font-size:1rem; color:#0c1a2e; }
    .gc-desc { font-size:.8rem; color:#9ca3af; margin-top:.15rem; }
    .gc-model-badge { display:inline-flex; align-items:center; gap:.35rem; font-size:.75rem; font-weight:600; padding:.3rem .7rem; border-radius:20px; border:1px solid; margin-bottom:.85rem; }
    .gc-footer { display:flex; justify-content:space-between; align-items:center; padding-top:.75rem; border-top:1px solid #f3f4f6; }
    .gc-members { font-size:.8rem; color:#9ca3af; display:flex; align-items:center; gap:.35rem; }
    .gc-arrow { color:#d1d5db; font-size:.85rem; transition:transform .2s; }
    .group-card:hover .gc-arrow { transform:translateX(4px); color:#0ea5e9; }
    .empty-state { grid-column:1/-1; text-align:center; padding:4rem; color:#9ca3af; }
    .field-label { font-weight:600; font-size:.875rem; color:#374151; }
  `]
})
export class GroupSelectComponent {
  showCreate = false;
  newGroup = { nombre: '', descripcion: '', llmModel: 'GPT-4o', color: '6c47ff' };

  myGroups = computed(() => this.ps.myGroups());

  constructor(private ps: PermissionService, private router: Router, private msg: MessageService) { }

  selectGroup(g: Group) {
    this.ps.setCurrentGroup(g.id);
    this.router.navigate(['/home/group', g.id]);
  }

  crearGrupo() {
    if (!this.newGroup.nombre.trim()) return;
    const uid = this.ps.currentUser()!.id;
    this.ps.createGroup({
      nombre: this.newGroup.nombre,
      descripcion: this.newGroup.descripcion,
      llmModel: this.newGroup.llmModel,
      color: '#' + this.newGroup.color,
      memberIds: [uid],
    });
    this.msg.add({ severity: 'success', summary: 'Grupo creado', life: 3000 });
    this.showCreate = false;
    this.newGroup = { nombre: '', descripcion: '', llmModel: 'GPT-4o', color: '6c47ff' };
  }
}
