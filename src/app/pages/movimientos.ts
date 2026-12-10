import { CommonModule } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { type Movement, type Product } from '../../shared/product';
import { OfflineQueueService } from '../core/offline-queue.service';
import { ProductosService } from '../core/productos.service';

@Component({selector:'app-movimientos',imports:[CommonModule,ReactiveFormsModule],templateUrl:'./movimientos.html',styleUrl:'./movimientos.css'})
export class Movimientos implements OnInit {
  private service=inject(ProductosService);queue=inject(OfflineQueueService);
  products=signal<Product[]>([]);movements=signal<Movement[]>([]);loading=signal(true);busy=signal(false);message=signal('');error=signal('');
  barcode=new FormControl('',{nonNullable:true});count=signal<{product:Product;qty:number}[]>([]);
  form=new FormGroup({productoId:new FormControl('',{nonNullable:true,validators:[Validators.required]}),tipo:new FormControl<Movement['tipo']>('entrada',{nonNullable:true}),cantidad:new FormControl(1,{nonNullable:true,validators:[Validators.required,Validators.min(1),Validators.pattern(/^\d+$/)]}),motivo:new FormControl('',{nonNullable:true,validators:[Validators.required,Validators.minLength(4)]})});
  ngOnInit(){this.load();window.addEventListener('online',()=>void this.sync());}
  load(){this.loading.set(true);forkJoin({products:this.service.buscarProductos(),movements:this.service.listarMovimientos()}).subscribe({next:r=>{this.products.set(r.products);this.movements.set(r.movements);this.loading.set(false);this.error.set('');},error:e=>{this.error.set(e.message);this.loading.set(false);}});}
  isOperator(){return localStorage.getItem('farmavista-role')==='operador';}
  selected(){return this.products().find(p=>p.id===this.form.controls.productoId.value);}
  register(){
    this.form.markAllAsTouched();if(this.form.invalid)return;
    const data=this.form.getRawValue();
    if(this.isOperator()&&data.tipo.startsWith('ajuste')){this.error.set('Los ajustes requieren aprobación de supervisor.');return;}
    if(!navigator.onLine){this.queue.enqueue(data);this.message.set('Movimiento en cola. Se enviará en orden al reconectar.');this.form.controls.motivo.reset();return;}
    this.busy.set(true);this.error.set('');this.service.registrarMovimiento(data).subscribe({next:()=>{this.message.set('Movimiento confirmado y registrado en Kardex.');this.form.controls.motivo.reset();this.busy.set(false);this.load();},error:e=>{this.error.set(e.message);this.busy.set(false);}});
  }
  async sync(){const sent=await this.queue.sync();if(sent){this.message.set(`${sent} movimiento(s) sincronizados en orden.`);this.load();}if(this.queue.conflict())this.error.set(this.queue.conflict());}
  scan(){const code=this.barcode.value.trim();const product=this.products().find(p=>p.codigoBarras===code||p.sku.toLowerCase()===code.toLowerCase());if(!product){this.error.set('Código no encontrado en el catálogo.');return;}this.error.set('');const current=this.count();const found=current.find(x=>x.product.id===product.id);this.count.set(found?current.map(x=>x.product.id===product.id?{...x,qty:x.qty+1}:x):[...current,{product,qty:1}]);this.barcode.setValue('');}
  typeLabel(m:Movement){return ({entrada:'Entrada',salida:'Salida',merma:'Merma',ajuste_entrada:'Ajuste +',ajuste_salida:'Ajuste −'} as Record<Movement['tipo'],string>)[m.tipo];}
  isOutgoing(m:Movement){return m.tipo==='salida'||m.tipo==='merma'||m.tipo==='ajuste_salida';}
}
