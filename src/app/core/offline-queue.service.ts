import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ProductosService, type MovementInput } from './productos.service';

type Pending = MovementInput & { queuedAt: string; id: string };
const key='farmavista-movement-queue';
@Injectable({providedIn:'root'})
export class OfflineQueueService {
  private service=inject(ProductosService);
  pending=signal<Pending[]>(this.read()); conflict=signal(''); syncing=signal(false);
  private read():Pending[]{try{return JSON.parse(localStorage.getItem(key)||'[]') as Pending[];}catch{return [];}}
  private persist(list:Pending[]){this.pending.set(list);localStorage.setItem(key,JSON.stringify(list));}
  enqueue(data:MovementInput){this.persist([...this.pending(),{...data,queuedAt:new Date().toISOString(),id:crypto.randomUUID()}]);}
  async sync():Promise<number>{
    if(this.syncing()||!navigator.onLine)return 0;
    this.syncing.set(true);this.conflict.set('');let count=0;
    try{
      while(this.pending().length){
        const next=this.pending()[0];
        try{await firstValueFrom(this.service.registrarMovimiento(next));this.persist(this.pending().slice(1));count++;}
        catch(e){this.conflict.set(e instanceof Error?e.message:'Conflicto de sincronización.');break;}
      }
    }finally{this.syncing.set(false);}
    return count;
  }
}
