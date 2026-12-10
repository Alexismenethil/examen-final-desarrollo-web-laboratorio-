import { Component, inject, OnInit, signal } from '@angular/core';
import { AbstractControl, AsyncValidatorFn, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { catchError, map, of, switchMap, timer } from 'rxjs';
import { categories, productInputSchema, type Product } from '../../shared/product';
import { ProductosService } from '../core/productos.service';

function marginValidator(control: AbstractControl): ValidationErrors|null {
  const cost=Number(control.get('costoCompra')?.value), price=Number(control.get('precioVenta')?.value);
  return cost>0&&price>0&&price<=cost ? {margin:true}:null;
}
@Component({selector:'app-product-dialog',imports:[ReactiveFormsModule],templateUrl:'./product-dialog.html',styleUrl:'./product-dialog.css'})
export class ProductDialog implements OnInit {
  private service=inject(ProductosService); private ref=inject(MatDialogRef<ProductDialog>);
  data=inject<Product|null>(MAT_DIALOG_DATA,{optional:true});
  categories=categories; saving=signal(false); error=signal('');
  private skuCheck: AsyncValidatorFn=(control)=>{
    const sku=String(control.value||'').toUpperCase();
    if(!/^[A-Z]{3}-\d{4}$/.test(sku)) return of(null);
    return timer(350).pipe(switchMap(()=>this.service.verificarSku(sku)),map(exists=>exists?{skuTaken:true}:null),catchError(()=>of({skuCheckFailed:true})));
  };
  form=new FormGroup({
    sku:new FormControl(this.data?.sku||'',{nonNullable:true,validators:[Validators.required,Validators.pattern(/^[A-Z]{3}-\d{4}$/)],asyncValidators:this.data?[]:[this.skuCheck]}),
    codigoBarras:new FormControl(this.data?.codigoBarras||'',{nonNullable:true,validators:[Validators.required,Validators.pattern(/^\d{8,13}$/)]}),
    nombre:new FormControl(this.data?.nombre||'',{nonNullable:true,validators:[Validators.required,Validators.minLength(4),Validators.maxLength(80)]}),
    categoria:new FormControl(this.data?.categoria||categories[0],{nonNullable:true,validators:[Validators.required]}),
    costoCompra:new FormControl(this.data?.costoCompra??0,{nonNullable:true,validators:[Validators.required,Validators.min(0.01)]}),
    precioVenta:new FormControl(this.data?.precioVenta??0,{nonNullable:true,validators:[Validators.required,Validators.min(0.01)]}),
    stockMinimo:new FormControl(this.data?.stockMinimo??1,{nonNullable:true,validators:[Validators.required,Validators.min(1),Validators.pattern(/^\d+$/)]}),
    stockInicial:new FormControl(0,{nonNullable:true,validators:[Validators.min(0),Validators.pattern(/^\d+$/)]}),
    esPerecedero:new FormControl(this.data?.esPerecedero??false,{nonNullable:true}),
    fechaVencimiento:new FormControl(this.data?.fechaVencimiento||'',{nonNullable:true}),
  },{validators:marginValidator});
  ngOnInit(){
    if(this.data)this.form.controls.sku.disable();
    this.form.controls.esPerecedero.valueChanges.subscribe(on=>{const expiry=this.form.controls.fechaVencimiento;if(on)expiry.setValidators([Validators.required]);else{expiry.clearValidators();expiry.setValue('');}expiry.updateValueAndValidity();});
    if(this.data?.esPerecedero){this.form.controls.fechaVencimiento.setValidators([Validators.required]);this.form.controls.fechaVencimiento.updateValueAndValidity();}
    this.ref.backdropClick().subscribe(()=>this.close());
    this.ref.keydownEvents().subscribe(event=>{if(event.key==='Escape')this.close();});
  }
  close(){if(this.form.dirty&&!window.confirm('Hay cambios sin guardar. ¿Cerrar el formulario?'))return;this.ref.close(false);}
  save(){
    this.form.markAllAsTouched();if(this.form.invalid||this.form.pending)return;
    const raw=this.form.getRawValue();
    const parsed=productInputSchema.safeParse({...raw,sku:raw.sku.toUpperCase(),codigoBarras:raw.codigoBarras.trim(),fechaVencimiento:raw.esPerecedero?raw.fechaVencimiento:null,stockInicial:this.data?0:raw.stockInicial});
    if(!parsed.success){this.error.set(parsed.error.issues[0]?.message||'Revisa los campos.');return;}
    this.saving.set(true);this.error.set('');
    const request=this.data?this.service.actualizarProducto(this.data.id,parsed.data):this.service.crearProducto(parsed.data);
    request.subscribe({next:()=>this.ref.close(true),error:e=>{this.error.set(e.message);this.saving.set(false);}});
  }
}
