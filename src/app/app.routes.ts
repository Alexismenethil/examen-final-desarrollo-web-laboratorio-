import { Routes } from '@angular/router';

export const routes: Routes = [
  { path:'', loadComponent:()=>import('./pages/dashboard').then(m=>m.Dashboard), title:'Resumen | FarmaVista' },
  { path:'catalogo', loadComponent:()=>import('./pages/catalogo').then(m=>m.Catalogo), title:'Catálogo | FarmaVista' },
  { path:'movimientos', loadComponent:()=>import('./pages/movimientos').then(m=>m.Movimientos), title:'Movimientos | FarmaVista' },
  { path:'**', redirectTo:'' },
];
