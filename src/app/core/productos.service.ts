import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, throwError } from 'rxjs';
import type { Movement, Product, ProductInput } from '../../shared/product';

export interface MovementInput { productoId: string; tipo: Movement['tipo']; cantidad: number; motivo: string; }
@Injectable({ providedIn: 'root' })
export class ProductosService {
  private http = inject(HttpClient);
  buscarProductos(termino = '', categoria = '', soloCriticos = false): Observable<Product[]> {
    let params = new HttpParams();
    if (termino.trim()) params = params.set('term', termino.trim());
    if (categoria) params = params.set('category', categoria);
    if (soloCriticos) params = params.set('critical', 'true');
    return this.http.get<Product[]>('/api/products', { params }).pipe(catchError(this.handleError));
  }
  verificarSku(sku: string): Observable<boolean> {
    return this.http.get<{ exists: boolean }>('/api/products/check-sku', { params: new HttpParams().set('sku', sku.trim().toUpperCase()) })
      .pipe(map(result => result.exists), catchError(this.handleError));
  }
  crearProducto(data: ProductInput): Observable<Product> {
    return this.http.post<Product>('/api/products', data).pipe(catchError(this.handleError));
  }
  actualizarProducto(id: string, data: ProductInput): Observable<Product> {
    return this.http.patch<Product>(`/api/products/${id}`, data).pipe(catchError(this.handleError));
  }
  descontinuarProducto(id: string): Observable<{ok:boolean}> {
    return this.http.delete<{ok:boolean}>(`/api/products/${id}`).pipe(catchError(this.handleError));
  }
  listarMovimientos(): Observable<Movement[]> { return this.http.get<Movement[]>('/api/movements').pipe(catchError(this.handleError)); }
  registrarMovimiento(data: MovementInput): Observable<Movement> { return this.http.post<Movement>('/api/movements', data).pipe(catchError(this.handleError)); }
  private handleError(error: HttpErrorResponse) {
    const message = error.error?.message || (error.status === 0 ? 'No se pudo conectar con la API local.' : `Error HTTP ${error.status}. Inténtalo nuevamente.`);
    return throwError(() => new Error(message));
  }
}
