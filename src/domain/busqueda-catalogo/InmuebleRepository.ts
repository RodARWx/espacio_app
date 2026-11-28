import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";

/**
 * Puerto de repositorio del contexto de Catálogo y Gestión de Inmuebles.
 * Desacopla la capa de dominio/aplicación de la implementación concreta en infraestructura.
 */
export interface InmuebleRepository {
  obtenerTodos(): Inmueble[];
  obtenerPorId(id: string): Inmueble | undefined;
  guardar(inmueble: Inmueble): void;
}
