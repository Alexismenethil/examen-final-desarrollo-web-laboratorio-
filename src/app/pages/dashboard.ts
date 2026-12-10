import { CommonModule } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MatDialog } from '@angular/material/dialog';
import { forkJoin } from 'rxjs';
import { categories, type Movement, type Product } from '../../shared/product';
import { ProductosService } from '../core/productos.service';
import { ProductDialog } from '../dialogs/product-dialog';
import { mdiPackageVariantClosed, mdiPackageVariant, mdiCashMultiple, mdiAlertCircle } from '@mdi/js';

@Component({selector:'app-dashboard',imports:[CommonModule,RouterLink],templateUrl:'./dashboard.html',styleUrl:'./dashboard.css'})
export class Dashboard implements OnInit {
  icons={products:mdiPackageVariantClosed,units:mdiPackageVariant,value:mdiCashMultiple,alert:mdiAlertCircle};
  private service=inject(ProductosService); private dialog=inject(MatDialog);
  products=signal<Product[]>([]); movements=signal<Movement[]>([]); loading=signal(true); error=signal('');
  totalValue=computed(()=>this.products().reduce((s,p)=>s+p.stockActual*p.costoCompra,0));
  saleValue=computed(()=>this.products().reduce((s,p)=>s+p.stockActual*p.precioVenta,0));
  totalUnits=computed(()=>this.products().reduce((s,p)=>s+p.stockActual,0));
  critical=computed(()=>this.products().filter(p=>p.stockActual<=p.stockMinimo).sort((a,b)=>(a.stockActual/a.stockMinimo)-(b.stockActual/b.stockMinimo)));
  healthy=computed(()=>this.products().length-this.critical().length);
  averageMargin=computed(()=>this.products().length?Math.round(this.products().reduce((s,p)=>s+(p.precioVenta-p.costoCompra)/p.precioVenta,0)/this.products().length*100):0);
  byCategory=computed(()=>categories.map(name=>({name,units:this.products().filter(p=>p.categoria===name).reduce((s,p)=>s+p.stockActual,0),minimum:this.products().filter(p=>p.categoria===name).reduce((s,p)=>s+p.stockMinimo,0)})));
  maxCategory=computed(()=>Math.max(1,...this.byCategory().flatMap(c=>[c.units,c.minimum])));
  recentMovements=computed(()=>this.movements().slice().sort((a,b)=>b.creadoEn.localeCompare(a.creadoEn)).slice(0,5));
  healthGradient=computed(()=>{if(!this.products().length)return '#e8eaed';const share=this.healthy()/this.products().length*100;return `conic-gradient(#38761d 0 ${share}%, #a61c00 ${share}% 100%)`;});
  ngOnInit(){this.load();}
  load(){this.loading.set(true);forkJoin({products:this.service.buscarProductos(),movements:this.service.listarMovimientos()}).subscribe({next:r=>{this.products.set(r.products);this.movements.set(r.movements);this.loading.set(false);this.error.set('');},error:e=>{this.error.set(e.message);this.loading.set(false);}});}
  newProduct(){if(localStorage.getItem('farmavista-role')==='operador')return;this.dialog.open(ProductDialog,{width:'680px',maxWidth:'calc(100vw - 24px)',disableClose:true,enterAnimationDuration:'0ms',exitAnimationDuration:'0ms'}).afterClosed().subscribe(saved=>{if(saved)this.load();});}
  isOperator(){return localStorage.getItem('farmavista-role')==='operador';}
  money(n:number){return new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN',maximumFractionDigits:0}).format(n);}
  missing(p:Product){return Math.max(0,p.stockMinimo-p.stockActual);}
}
