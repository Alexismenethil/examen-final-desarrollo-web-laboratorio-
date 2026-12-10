import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import assert from 'node:assert/strict';

const dir=mkdtempSync(join(tmpdir(),'farmavista-api-'));
const port=33014;
const child=spawn('./node_modules/.bin/tsx',['server/index.ts'],{env:{...process.env,PORT:String(port),DATA_FILE:join(dir,'data.json')},stdio:'ignore'});
const base=`http://127.0.0.1:${port}/api`;
async function request(path,method='GET',body,role='supervisor'){
  const response=await fetch(base+path,{method,headers:{'content-type':'application/json','x-role':role},body:body?JSON.stringify(body):undefined});
  return {status:response.status,body:await response.json()};
}
try{
  let ready=false;for(let i=0;i<80;i++){try{const r=await request('/health');if(r.status===200){ready=true;break;}}catch{}await new Promise(r=>setTimeout(r,100));}
  assert(ready,'La API aislada no inició.');
  const first=await request('/products');assert.equal(first.body.length,12);
  const data={sku:'MED-9999',codigoBarras:'7759000000012',nombre:'Producto aislado de prueba',categoria:'Analgésicos',costoCompra:3,precioVenta:6,stockMinimo:2,stockInicial:3,esPerecedero:false,fechaVencimiento:null};
  assert.equal((await request('/products','POST',{...data,precioVenta:2})).status,422,'Rechaza precio sin margen.');
  assert.equal((await request('/products','POST',data,'operador')).status,403,'Operador no crea productos.');
  const created=await request('/products','POST',data);assert.equal(created.status,201);assert.equal(created.body.stockActual,3);
  assert.equal((await request('/products','POST',data)).status,409,'SKU único.');
  assert.equal((await request('/products','POST',{...data,sku:'MED-9998'})).status,409,'Código único.');
  const id=created.body.id;
  assert.equal((await request(`/products/${id}`,'PATCH',{...data,sku:'MED-1111'})).status,422,'SKU inmutable.');
  assert.equal((await request('/movements','POST',{productoId:id,tipo:'salida',cantidad:4,motivo:'Venta de prueba'})).status,409,'No hay stock negativo.');
  assert.equal((await request('/movements','POST',{productoId:id,tipo:'salida',cantidad:2,motivo:'Venta de prueba'})).status,201);
  const critical=await request('/products?critical=true');assert(critical.body.some(p=>p.id===id&&p.stockActual===1));
  assert.equal((await request('/movements','POST',{productoId:id,tipo:'ajuste_entrada',cantidad:1,motivo:'Corrección auditada'},'operador')).status,403);
  assert.equal((await request(`/products/${id}`,'DELETE')).status,200);
  assert(!(await request('/products')).body.some(p=>p.id===id),'Borrado lógico en catálogo.');
  assert((await request('/movements')).body.some(m=>m.productoId===id),'Historial preservado.');
  console.log(JSON.stringify({checks:12,passed:true,createdId:id,initialStock:3,stockAfterSale:1,softDelete:true},null,2));
}finally{child.kill('SIGTERM');rmSync(dir,{recursive:true,force:true});}
