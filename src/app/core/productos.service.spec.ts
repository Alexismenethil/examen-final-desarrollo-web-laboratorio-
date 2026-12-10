import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ProductosService } from './productos.service';

describe('ProductosService', () => {
  let service: ProductosService;
  let http: HttpTestingController;
  beforeEach(() => {
    TestBed.configureTestingModule({ providers:[ProductosService,provideHttpClient(),provideHttpClientTesting()] });
    service=TestBed.inject(ProductosService);http=TestBed.inject(HttpTestingController);
  });
  afterEach(()=>http.verify());

  it('hace una sola búsqueda GET con los tres filtros combinados', () => {
    let received:unknown;
    service.buscarProductos('  para ', 'Analgésicos', true).subscribe(rows=>received=rows);
    const req=http.expectOne(r=>r.url==='/api/products');
    expect(req.request.method).toBe('GET');
    expect(req.request.params.get('term')).toBe('para');
    expect(req.request.params.get('category')).toBe('Analgésicos');
    expect(req.request.params.get('critical')).toBe('true');
    req.flush([]);expect(received).toEqual([]);
  });

  it('transforma la respuesta de verificación SKU a verdadero y falso', () => {
    let exists=false;let available=true;
    service.verificarSku('med-4821').subscribe(result=>exists=result);
    const first=http.expectOne(r=>r.url==='/api/products/check-sku');
    expect(first.request.params.get('sku')).toBe('MED-4821');first.flush({exists:true});
    service.verificarSku('MED-9999').subscribe(result=>available=result);
    http.expectOne(r=>r.url==='/api/products/check-sku').flush({exists:false});
    expect(exists).toBeTrue();expect(available).toBeFalse();
  });

  it('convierte un error HTTP 500 al crear en un mensaje controlado', () => {
    let message='';
    service.crearProducto({sku:'MED-9999',codigoBarras:'7751234567000',nombre:'Producto de prueba',categoria:'Analgésicos',costoCompra:2,precioVenta:4,stockMinimo:1,stockInicial:0,esPerecedero:false,fechaVencimiento:null}).subscribe({error:e=>message=e.message});
    const req=http.expectOne('/api/products');expect(req.request.method).toBe('POST');
    req.flush({message:'Fallo del servidor controlado.'},{status:500,statusText:'Internal Server Error'});
    expect(message).toBe('Fallo del servidor controlado.');
  });

  it('omite parámetros vacíos en una búsqueda general', () => {
    service.buscarProductos().subscribe();
    const req=http.expectOne('/api/products');
    expect(req.request.params.keys()).toEqual([]);req.flush([]);
  });
});
