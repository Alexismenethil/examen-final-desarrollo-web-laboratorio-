import express from 'express';
import { existsSync, readFileSync, writeFileSync, renameSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomUUID } from 'node:crypto';
import { categories, movementDelta, movementSchema, productInputSchema, type Movement, type Product, type ValidProductInput } from '../src/shared/product.ts';

type StoredProduct = Omit<Product, 'stockActual'>;
type Store = { products: StoredProduct[]; movements: Movement[] };
const dataPath = process.env.DATA_FILE || join(dirname(fileURLToPath(import.meta.url)), 'data.json');
const opening = [
  ['MED-4821','7751234567890','Paracetamol 500 mg · caja x 20','Analgésicos',4.5,8.9,20,12,true,'2027-08-15'],
  ['VIT-1002','7751234567891','Vitamina C 1000 mg · 30 tabletas','Vitaminas',11.5,19.9,18,64,true,'2028-02-10'],
  ['DER-1303','7751234567892','Protector solar FPS 50 · 120 ml','Dermocosmética',28,49.9,10,36,true,'2027-11-01'],
  ['CUI-2404','7751234567893','Gel antibacterial aloe · 500 ml','Cuidado personal',7.2,14.9,14,55,true,'2028-04-22'],
  ['PRI-3505','7751234567894','Kit de primeros auxilios compacto','Primeros auxilios',34,59,8,7,false,null],
  ['RES-4606','7751234567895','Jarabe para la tos · 120 ml','Respiratorio',10.4,18.5,15,9,true,'2027-09-18'],
  ['MED-5707','7751234567896','Ibuprofeno 400 mg · caja x 10','Analgésicos',6.2,12.4,20,42,true,'2028-01-05'],
  ['VIT-6808','7751234567897','Multivitamínico diario · 60 cápsulas','Vitaminas',21,38.5,12,24,true,'2028-06-30'],
  ['DER-7909','7751234567898','Crema hidratante ceramidas · 50 g','Dermocosmética',19.9,36.9,10,28,true,'2027-12-15'],
  ['PRI-8010','7751234567899','Gasas estériles · paquete x 10','Primeros auxilios',3.1,6.9,30,81,false,null],
  ['RES-9111','7751234567800','Solución salina nasal · 30 ml','Respiratorio',5.8,11.5,18,13,true,'2028-03-11'],
  ['CUI-0222','7751234567801','Cepillo dental suave premium','Cuidado personal',4.2,9.5,15,58,false,null],
] as const;
function seed(): Store {
  const products: StoredProduct[] = []; const movements: Movement[] = [];
  opening.forEach((row, i) => {
    const [sku,codigoBarras,nombre,categoria,costoCompra,precioVenta,stockMinimo,qty,esPerecedero,fechaVencimiento] = row;
    const id = `p${i+1}`; const creadoEn = new Date(Date.UTC(2026,11,10-i)).toISOString();
    products.push({ id, sku, codigoBarras, nombre, categoria: categoria as typeof categories[number], costoCompra, precioVenta, stockMinimo, esPerecedero, fechaVencimiento, activo: true, creadoEn });
    movements.push({ id:`m${i+1}`, productoId:id, sku, producto:nombre, tipo:'entrada', cantidad:qty, motivo:'Saldo inicial auditado', creadoEn });
  });
  return { products, movements };
}
function read(): Store { if (!existsSync(dataPath)) { const s=seed(); write(s); return s; } return JSON.parse(readFileSync(dataPath,'utf8')) as Store; }
function write(s: Store) { const tmp=`${dataPath}.tmp`; writeFileSync(tmp,JSON.stringify(s,null,2)); renameSync(tmp,dataPath); }
function withStock(s: Store, p: StoredProduct): Product { return { ...p, stockActual:s.movements.filter(m=>m.productoId===p.id).reduce((sum,m)=>sum+movementDelta(m),0) }; }
function error(res: express.Response, status: number, message: string) { return res.status(status).json({ message }); }
const app=express(); app.use(express.json());
app.use((req,res,next)=>{ res.setHeader('Cache-Control','no-store'); next(); });
app.get('/api/health',(_req,res)=>res.json({ok:true}));
app.get('/api/products',(req,res)=>{
  const s=read(); const term=String(req.query.term||'').trim().toLocaleLowerCase('es'); const category=String(req.query.category||''); const critical=req.query.critical==='true';
  let list=s.products.filter(p=>p.activo).map(p=>withStock(s,p));
  if(term) list=list.filter(p=>`${p.nombre} ${p.sku} ${p.codigoBarras}`.toLocaleLowerCase('es').includes(term));
  if(category) list=list.filter(p=>p.categoria===category);
  if(critical) list=list.filter(p=>p.stockActual<=p.stockMinimo);
  res.json(list.sort((a,b)=>a.nombre.localeCompare(b.nombre,'es')));
});
app.get('/api/products/check-sku',(req,res)=>{ const sku=String(req.query.sku||'').trim().toUpperCase(); res.json({exists:read().products.some(p=>p.sku===sku)}); });
app.post('/api/products',(req,res)=>{
  if(req.header('x-role')==='operador') return error(res,403,'Solo el supervisor puede crear productos.');
  const parsed=productInputSchema.safeParse(req.body); if(!parsed.success) return error(res,422,parsed.error.issues[0]?.message||'Datos inválidos.');
  const s=read(); const v=parsed.data;
  if(s.products.some(p=>p.sku===v.sku)) return error(res,409,'El SKU ya existe.');
  if(s.products.some(p=>p.codigoBarras===v.codigoBarras)) return error(res,409,'El código de barras ya existe.');
  const {stockInicial,...fields}=v; const p:StoredProduct={...fields,id:randomUUID(),activo:true,creadoEn:new Date().toISOString()}; s.products.push(p);
  if(stockInicial) s.movements.push({id:randomUUID(),productoId:p.id,sku:p.sku,producto:p.nombre,tipo:'entrada',cantidad:stockInicial,motivo:'Apertura de inventario',creadoEn:new Date().toISOString()});
  write(s); res.status(201).json(withStock(s,p));
});
app.patch('/api/products/:id',(req,res)=>{
  if(req.header('x-role')==='operador') return error(res,403,'Solo el supervisor puede editar productos.');
  const s=read(); const idx=s.products.findIndex(p=>p.id===req.params['id']&&p.activo); if(idx<0) return error(res,404,'Producto no encontrado.');
  const old=s.products[idx]; if(req.body?.sku!==old.sku) return error(res,422,'El SKU no se puede modificar.');
  const parsed=productInputSchema.safeParse({...req.body,stockInicial:0}); if(!parsed.success) return error(res,422,parsed.error.issues[0]?.message||'Datos inválidos.');
  const v=parsed.data; if(s.products.some(p=>p.id!==old.id&&p.codigoBarras===v.codigoBarras)) return error(res,409,'El código de barras ya existe.');
  const {stockInicial:_,...fields}=v; s.products[idx]={...old,...fields}; write(s); res.json(withStock(s,s.products[idx]));
});
app.delete('/api/products/:id',(req,res)=>{
  if(req.header('x-role')==='operador') return error(res,403,'Solo el supervisor puede descontinuar productos.');
  const s=read(); const p=s.products.find(p=>p.id===req.params['id']&&p.activo); if(!p) return error(res,404,'Producto no encontrado.');
  p.activo=false; write(s); res.json({ok:true,softDeleted:true});
});
app.get('/api/movements',(_req,res)=>res.json(read().movements.slice().sort((a,b)=>b.creadoEn.localeCompare(a.creadoEn))));
app.post('/api/movements',(req,res)=>{
  const parsed=movementSchema.safeParse(req.body); if(!parsed.success) return error(res,422,parsed.error.issues[0]?.message||'Movimiento inválido.');
  if(parsed.data.tipo.startsWith('ajuste')&&req.header('x-role')==='operador') return error(res,403,'Solo el supervisor puede aprobar ajustes.');
  const s=read(); const p=s.products.find(p=>p.id===parsed.data.productoId&&p.activo); if(!p) return error(res,404,'Producto no encontrado.');
  const current=withStock(s,p).stockActual; const delta=movementDelta(parsed.data);
  if(current+delta<0) return error(res,409,`Stock insuficiente: quedan ${current} unidades. Revisa el inventario físico.`);
  const m:Movement={...parsed.data,id:randomUUID(),sku:p.sku,producto:p.nombre,creadoEn:new Date().toISOString()};
  s.movements.push(m); write(s); res.status(201).json(m);
});
app.use((err: unknown,_req:express.Request,res:express.Response,_next:express.NextFunction)=>error(res,400,err instanceof Error?err.message:'Solicitud inválida.'));
const port=Number(process.env.PORT||3000);
const host=process.env.HOST||'127.0.0.1';
app.listen(port,host,()=>console.log(`FarmaVista API http://localhost:${port}`));
