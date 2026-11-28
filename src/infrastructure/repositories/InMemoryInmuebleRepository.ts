import { InmuebleRepository } from "@/domain/busqueda-catalogo/InmuebleRepository";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { crearCatalogoInicial } from "@/infrastructure/seed/datosIniciales";

/**
 * Implementación en memoria del puerto InmuebleRepository (Capa de Infraestructura).
 * Inicializa el catálogo con los datos semilla oficiales de ESPACIO.
 */
export class InMemoryInmuebleRepository implements InmuebleRepository {
  private readonly inmuebles: Map<string, Inmueble>;

  constructor(iniciales: Inmueble[] = crearCatalogoInicial()) {
    this.inmuebles = new Map(iniciales.map((inm) => [inm.id, inm]));
  }

  public obtenerTodos(): Inmueble[] {
    return Array.from(this.inmuebles.values());
  }

  public obtenerPorId(id: string): Inmueble | undefined {
    return this.inmuebles.get(id);
  }

  public guardar(inmueble: Inmueble): void {
    this.inmuebles.set(inmueble.id, inmueble);
  }
}
