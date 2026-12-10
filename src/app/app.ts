import { Component, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { mdiViewDashboard, mdiPackageVariantClosed, mdiClipboardTextClock, mdiMedicalBag } from '@mdi/js';

@Component({
  imports: [RouterOutlet,RouterLink,RouterLinkActive],
  selector: 'app-root',
  styleUrl: './app.css',
  templateUrl: './app.html',
})
export class App {
  protected icons = { dashboard:mdiViewDashboard, catalogue:mdiPackageVariantClosed, movements:mdiClipboardTextClock, medical:mdiMedicalBag };
  protected date=new Intl.DateTimeFormat('es-PE',{day:'2-digit',month:'long',year:'numeric'}).format(new Date());
  protected role: 'supervisor'|'operador' = 'supervisor';
  constructor() { if(localStorage.getItem('farmavista-role')==='operador') this.role='operador'; }
  switchRole() { this.role=this.role==='supervisor'?'operador':'supervisor'; localStorage.setItem('farmavista-role',this.role); }
}
