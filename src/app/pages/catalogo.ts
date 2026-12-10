import { CommonModule } from '@angular/common';
import { AfterViewInit, Component, OnDestroy, OnInit, ViewChild, inject, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { MatPaginator, MatPaginatorModule } from '@angular/material/paginator';
import { MatProgressBarModule } from '@angular/material/progress-bar';
import { MatTableDataSource, MatTableModule } from '@angular/material/table';
import { BehaviorSubject, catchError, combineLatest, debounceTime, distinctUntilChanged, of, startWith, Subscription, switchMap, tap } from 'rxjs';
import { categories, type Product } from '../../shared/product';
import { ProductosService } from '../core/productos.service';
import { ProductDialog } from '../dialogs/product-dialog';
import { mdiPill } from '@mdi/js';

@Component({selector:'app-catalogo',imports:[CommonModule,ReactiveFormsModule,MatTableModule,MatPaginatorModule,MatProgressBarModule],templateUrl:'./catalogo.html',styleUrl:'./catalogo.css'})
export class Catalogo implements OnInit,AfterViewInit,OnDestroy {
  pillIcon=mdiPill;
  private service=inject(ProductosService);private dialog=inject(MatDialog);private subscription?:Subscription;
  @ViewChild(MatPaginator) paginator!:MatPaginator;
  categories=categories; term=new FormControl('',{nonNullable:true}); category=new FormControl('',{nonNullable:true}); critical=new FormControl(false,{nonNullable:true});
  refresh$=new BehaviorSubject(0); loading=signal(false); error=signal(''); success=signal('');
  dataSource=new MatTableDataSource<Product>([]); columns=['producto','categoria','precio','existencia','estado','acciones'];
  isOperator(){return localStorage.getItem('farmavista-role')==='operador';}
  ngOnInit(){
    const term$=this.term.valueChanges.pipe(startWith(this.term.value),debounceTime(350),distinctUntilChanged());
    const category$=this.category.valueChanges.pipe(startWith(this.category.value),distinctUntilChanged());
    const critical$=this.critical.valueChanges.pipe(startWith(this.critical.value),distinctUntilChanged());
    this.subscription=combineLatest([term$,category$,critical$,this.refresh$]).pipe(
      tap(()=>{this.loading.set(true);this.error.set('');}),
      switchMap(([term,category,critical])=>this.service.buscarProductos(term,category,critical).pipe(catchError(e=>{this.error.set(e.message);return of([] as Product[]);})))
    ).subscribe(rows=>{this.dataSource.data=rows;this.loading.set(false);if(this.paginator)this.paginator.firstPage();});
  }
  ngAfterViewInit(){this.dataSource.paginator=this.paginator;}
  ngOnDestroy(){this.subscription?.unsubscribe();}
  reload(){this.refresh$.next(this.refresh$.value+1);}
  open(product?:Product){if(this.isOperator())return;this.dialog.open(ProductDialog,{data:product||null,width:'680px',maxWidth:'calc(100vw - 24px)',disableClose:true,panelClass:'product-dialog-panel',enterAnimationDuration:'0ms',exitAnimationDuration:'0ms'}).afterClosed().subscribe(saved=>{if(saved){this.success.set(product?'Producto actualizado.':'Producto creado.');this.reload();}});}
  discontinue(product:Product){if(this.isOperator())return;if(!window.confirm(`¿Descontinuar ${product.nombre}? Su historial permanecerá intacto.`))return;this.service.descontinuarProducto(product.id).subscribe({next:()=>{this.success.set('Producto descontinuado sin borrar el historial.');this.reload();},error:e=>this.error.set(e.message)});}
  money(n:number){return new Intl.NumberFormat('es-PE',{style:'currency',currency:'PEN'}).format(n);}
}
