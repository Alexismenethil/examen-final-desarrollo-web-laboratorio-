import { z } from 'zod';

export const categories = ['Analgésicos', 'Vitaminas', 'Dermocosmética', 'Cuidado personal', 'Primeros auxilios', 'Respiratorio'] as const;
export type Category = typeof categories[number];

export const productInputSchema = z.object({
  sku: z.string().trim().toUpperCase().regex(/^[A-Z]{3}-\d{4}$/, 'Usa el formato MED-0000.'),
  codigoBarras: z.string().trim().regex(/^\d{8,13}$/, 'Ingresa de 8 a 13 dígitos.'),
  nombre: z.string().trim().min(4, 'Escribe al menos 4 caracteres.').max(80),
  categoria: z.enum(categories),
  costoCompra: z.number().positive('El costo debe ser mayor que cero.'),
  precioVenta: z.number().positive('El precio debe ser mayor que cero.'),
  stockMinimo: z.number().int().positive('El mínimo debe ser un entero positivo.'),
  esPerecedero: z.boolean(),
  fechaVencimiento: z.string().nullable(),
  stockInicial: z.number().int().nonnegative().default(0),
}).refine(v => v.precioVenta > v.costoCompra, { path: ['precioVenta'], message: 'El precio debe superar el costo.' })
  .refine(v => !v.esPerecedero || !!v.fechaVencimiento, { path: ['fechaVencimiento'], message: 'La fecha es obligatoria para perecederos.' });

export type ProductInput = z.input<typeof productInputSchema>;
export type ValidProductInput = z.output<typeof productInputSchema>;
export interface Product extends Omit<ValidProductInput, 'stockInicial'> {
  id: string;
  activo: boolean;
  stockActual: number;
  creadoEn: string;
}
export type MovementType = 'entrada' | 'salida' | 'merma' | 'ajuste_entrada' | 'ajuste_salida';
export interface Movement {
  id: string;
  productoId: string;
  sku: string;
  producto: string;
  tipo: MovementType;
  cantidad: number;
  motivo: string;
  creadoEn: string;
}
export const movementSchema = z.object({
  productoId: z.string().min(1),
  tipo: z.enum(['entrada', 'salida', 'merma', 'ajuste_entrada', 'ajuste_salida']),
  cantidad: z.number().int().positive(),
  motivo: z.string().trim().min(4).max(160),
});
export const movementDelta = (m: Pick<Movement, 'tipo' | 'cantidad'>) =>
  m.tipo === 'entrada' || m.tipo === 'ajuste_entrada' ? m.cantidad : -m.cantidad;
