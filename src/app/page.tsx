"use client";

import { ConfirmarVisitaUseCase } from "@/application/agendamiento-visitas/ConfirmarVisitaUseCase";
import { SolicitarVisitaUseCase } from "@/application/agendamiento-visitas/SolicitarVisitaUseCase";
import { BuscarInmueblesUseCase } from "@/application/busqueda-catalogo/BuscarInmueblesUseCase";
import { CompararInmueblesUseCase } from "@/application/busqueda-catalogo/CompararInmueblesUseCase";
import { PublicarInmuebleUseCase } from "@/application/gestion-verificacion/PublicarInmuebleUseCase";
import { VerificarInmuebleUseCase } from "@/application/gestion-verificacion/VerificarInmuebleUseCase";
import { AdministradorPanelView } from "@/components/AdministradorPanelView";
import { BusquedaCatalogoView } from "@/components/BusquedaCatalogoView";
import { CodigoQrModal } from "@/components/CodigoQrModal";
import { ComparadorModal } from "@/components/ComparadorModal";
import { CompararView } from "@/components/CompararView";
import { EncajeEspacialView } from "@/components/EncajeEspacialView";
import { EspacioHeader, PasoArrendatario } from "@/components/EspacioHeader";
import { FichaInmuebleView } from "@/components/FichaInmuebleView";
import { PropietarioPanelView } from "@/components/PropietarioPanelView";
import { AgendaService } from "@/domain/agendamiento-visitas/AgendaService";
import { FranjaHoraria } from "@/domain/agendamiento-visitas/FranjaHoraria";
import { SolicitudVisita } from "@/domain/agendamiento-visitas/SolicitudVisita";
import { CroquisReferencial } from "@/domain/gestion-verificacion/CroquisReferencial";
import { DimensionReferencial } from "@/domain/gestion-verificacion/DimensionReferencial";
import { Inmueble } from "@/domain/gestion-verificacion/Inmueble";
import { DomainRuleViolationException } from "@/domain/shared/DomainRuleViolationException";
import { RolActor, TipoInmueble } from "@/domain/shared/UbicuoTypes";
import { InMemoryAgendaRepository } from "@/infrastructure/repositories/InMemoryAgendaRepository";
import { InMemoryInmuebleRepository } from "@/infrastructure/repositories/InMemoryInmuebleRepository";
import { AlertTriangle, CheckCircle2, X } from "lucide-react";
import { useMemo, useState } from "react";

const CENTRO_LA_CAROLINA = { latitud: -0.180653, longitud: -78.484699 };

const inmuebleRepository = new InMemoryInmuebleRepository();
const agendaRepository = new InMemoryAgendaRepository();
const buscarInmueblesUseCase = new BuscarInmueblesUseCase(inmuebleRepository);
const compararInmueblesUseCase = new CompararInmueblesUseCase(inmuebleRepository);
const publicarInmuebleUseCase = new PublicarInmuebleUseCase(inmuebleRepository);
const verificarInmuebleUseCase = new VerificarInmuebleUseCase(inmuebleRepository);
const solicitarVisitaUseCase = new SolicitarVisitaUseCase(inmuebleRepository, agendaRepository);
const confirmarVisitaUseCase = new ConfirmarVisitaUseCase(agendaRepository);
const agendaService = new AgendaService();

export default function EspacioHome() {
  const [rolActual, setRolActual] = useState<RolActor>("ARRENDATARIO");
  const [pasoActual, setPasoActual] = useState<PasoArrendatario>("BUSQUEDA");
  const [inmuebles, setInmuebles] = useState<Inmueble[]>(() =>
    inmuebleRepository.obtenerTodos()
  );
  const [franjas, setFranjas] = useState<FranjaHoraria[]>(() =>
    agendaRepository.obtenerTodasLasFranjas()
  );
  const [solicitudes, setSolicitudes] = useState<SolicitudVisita[]>(() =>
    agendaRepository.obtenerTodasLasSolicitudes()
  );

  // Filtros dimensionales y geoespaciales
  const [textoBusqueda, setTextoBusqueda] = useState("");
  const [tipoFiltro, setTipoFiltro] = useState<TipoInmueble | "TODOS">("TODOS");
  const [precioMaximo, setPrecioMaximo] = useState<number>(650);
  const [areaMinima, setAreaMinima] = useState<number>(40);
  const [anchoMinimo, setAnchoMinimo] = useState<number>(4);
  const [largoMinimo, setLargoMinimo] = useState<number>(6);
  const [radioMetros, setRadioMetros] = useState<number>(5000);
  const [soloBanoPropio, setSoloBanoPropio] = useState<boolean>(false);
  const [soloVerificados, setSoloVerificados] = useState<boolean>(false);
  const [pagina, setPagina] = useState<number>(1);

  // Selección de FichaInmueble, Comparador y QR
  const [fichaSeleccionadaId, setFichaSeleccionadaId] = useState<string>("inm-carolina-01");
  const [compararIds, setCompararIds] = useState<string[]>([
    "inm-carolina-01",
    "inm-inaquito-02",
  ]);
  const [mostrarComparadorModal, setMostrarComparadorModal] = useState<boolean>(false);
  const [qrInput, setQrInput] = useState<string>("");
  const [mostrarQrModal, setMostrarQrModal] = useState<boolean>(false);

  // Herramienta Encaje Espacial
  const [equipoLargoM, setEquipoLargoM] = useState<number>(7.0);
  const [equipoAnchoM, setEquipoAnchoM] = useState<number>(4.5);
  const [incluirHolgura, setIncluirHolgura] = useState<boolean>(true);
  const [alertaDominio, setAlertaDominio] = useState<{
    tipo: "ok" | "error";
    mensaje: string;
  } | null>(null);

  // Formulario CU-01 Propietario
  const [nuevoTitulo, setNuevoTitulo] = useState("");
  const [nuevoSector, setNuevoSector] = useState("La Carolina, Quito");
  const [nuevoTipo, setNuevoTipo] = useState<TipoInmueble>("COMERCIAL");
  const [nuevoCanon, setNuevoCanon] = useState(520);
  const [nuevaArea, setNuevaArea] = useState(55);
  const [nuevoLargo, setNuevoLargo] = useState(11);
  const [nuevoAncho, setNuevoAncho] = useState(5);
  const [esSpamPrueba, setEsSpamPrueba] = useState(false);

  const resultadoBusqueda = useMemo(
    () =>
      buscarInmueblesUseCase.ejecutar({
        centro: CENTRO_LA_CAROLINA,
        radioMetros,
        tipoInmueble: tipoFiltro,
        precioMaximoUsd: precioMaximo,
        areaMinimaM2: areaMinima,
        largoMinimoM: largoMinimo,
        anchoMinimoM: anchoMinimo,
        soloBanoPropio,
        soloVerificados,
        textoBusqueda,
        pagina,
        tamanoLote: 10,
      }),
    [
      inmuebles,
      radioMetros,
      tipoFiltro,
      precioMaximo,
      areaMinima,
      anchoMinimo,
      largoMinimo,
      soloBanoPropio,
      soloVerificados,
      textoBusqueda,
      pagina,
    ]
  );

  const fichaSeleccionada = useMemo(
    () => inmuebles.find((i) => i.id === fichaSeleccionadaId) ?? inmuebles[0],
    [inmuebles, fichaSeleccionadaId]
  );

  const franjasFicha = useMemo(
    () => franjas.filter((f) => f.inmuebleId === fichaSeleccionada?.id),
    [franjas, fichaSeleccionada]
  );

  const solicitudesArrendatarioActual = useMemo(
    () => solicitudes.filter((s) => s.arrendatarioId === "arr-sebastian"),
    [solicitudes]
  );

  const solicitudesPropietarioActual = useMemo(
    () => solicitudes.filter((s) => s.propietarioId === "prop-demo"),
    [solicitudes]
  );

  const evaluacionEncaje = useMemo(() => {
    const dim = fichaSeleccionada?.dimensionReferencial;
    const holgura = incluirHolgura ? 0.5 : 0;
    const largoReq = Number((equipoLargoM + holgura).toFixed(2));
    const anchoReq = Number((equipoAnchoM + holgura).toFixed(2));
    const largoDisp = dim?.largoM ?? 0;
    const anchoDisp = dim?.anchoM ?? 0;
    const margenLargo = Number((largoDisp - largoReq).toFixed(2));
    const margenAncho = Number((anchoDisp - anchoReq).toFixed(2));
    return {
      largoReq,
      anchoReq,
      largoDisp,
      anchoDisp,
      margenLargo,
      margenAncho,
      encaja: margenLargo >= 0 && margenAncho >= 0,
    };
  }, [fichaSeleccionada, equipoLargoM, equipoAnchoM, incluirHolgura]);

  const parComparacion = useMemo(() => {
    if (compararIds.length !== 2) return null;
    const a = inmuebleRepository.obtenerPorId(compararIds[0]);
    const b = inmuebleRepository.obtenerPorId(compararIds[1]);
    return a && b ? { a, b } : null;
  }, [compararIds, inmuebles]);

  const resultadoComparacion = useMemo(() => {
    if (compararIds.length !== 2) return null;
    try {
      return compararInmueblesUseCase.ejecutar(compararIds[0], compararIds[1]);
    } catch {
      return null;
    }
  }, [compararIds, inmuebles]);

  const mostrarErrorDominio = (err: unknown) => {
    if (err instanceof DomainRuleViolationException) {
      setAlertaDominio({ tipo: "error", mensaje: err.message });
    }
  };

  const toggleComparar = (id: string) => {
    setCompararIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      return prev.length >= 2 ? [prev[1], id] : [...prev, id];
    });
  };

  const handleSolicitarVisita = (franja: FranjaHoraria) => {
    if (!fichaSeleccionada) return;
    try {
      solicitarVisitaUseCase.ejecutar({
        id: `sol-${Date.now()}`,
        inmuebleId: fichaSeleccionada.id,
        arrendatarioId: "arr-sebastian",
        arrendatarioNombre: "Sebastián (Arrendatario)",
        franjaHorariaId: franja.id,
        notaArrendatario: "Interesado en verificar medidas reales y distribución.",
      });
      setSolicitudes(agendaRepository.obtenerTodasLasSolicitudes());
      setAlertaDominio({
        tipo: "ok",
        mensaje: `SolicitudVisita emitida en estado SOLICITADA para ${franja.fechaIso} (${franja.horaInicio}-${franja.horaFin}). Contacto oculto hasta confirmación (RN-05).`,
      });
    } catch (err) {
      mostrarErrorDominio(err);
    }
  };

  const handleConfirmarVisita = (solicitud: SolicitudVisita) => {
    try {
      confirmarVisitaUseCase.ejecutar({ solicitudId: solicitud.id });
      setSolicitudes(agendaRepository.obtenerTodasLasSolicitudes());
      setFranjas(agendaRepository.obtenerTodasLasFranjas());
      setAlertaDominio({
        tipo: "ok",
        mensaje:
          "SolicitudVisita CONFIRMADA (RN-01). FranjaHoraria bloqueada y datos de contacto liberados (RN-05).",
      });
    } catch (err) {
      mostrarErrorDominio(err);
    }
  };

  const handlePublicarInmueble = (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const dimension = new DimensionReferencial({
        areaUtilM2: nuevaArea,
        largoM: nuevoLargo,
        anchoM: nuevoAncho,
        ambientes: [
          {
            nombre: "Área principal",
            largoM: Number((nuevoLargo * 0.75).toFixed(1)),
            anchoM: nuevoAncho,
            areaM2: Number((nuevaArea * 0.75).toFixed(1)),
          },
          {
            nombre: "Baño + Servicio",
            largoM: Number((nuevoLargo * 0.25).toFixed(1)),
            anchoM: nuevoAncho,
            areaM2: Number((nuevaArea * 0.25).toFixed(1)),
          },
        ],
      });
      const croquis = new CroquisReferencial({
        descripcionDistribucion:
          "Distribución generada desde registro técnico del Propietario con medidas verificables.",
        zonas: [
          {
            etiqueta: "Área Principal",
            xPorcentaje: 5,
            yPorcentaje: 10,
            anchoPorcentaje: 64,
            altoPorcentaje: 80,
            medidaTexto: `${Number((nuevaArea * 0.75).toFixed(1))} m²`,
          },
          {
            etiqueta: "Baño + Servicio",
            xPorcentaje: 71,
            yPorcentaje: 10,
            anchoPorcentaje: 24,
            altoPorcentaje: 80,
            medidaTexto: `${Number((nuevaArea * 0.25).toFixed(1))} m²`,
          },
        ],
      });
      const nuevoId = `inm-${Date.now()}`;
      publicarInmuebleUseCase.ejecutar({
        id: nuevoId,
        titulo: nuevoTitulo || "Nuevo Espacio en Arriendo",
        descripcion: "Publicado desde módulo CU-01 con especificación espacial completa.",
        tipoInmueble: nuevoTipo,
        canonMensualUsd: nuevoCanon,
        sector: nuevoSector,
        direccion: "Sector La Carolina, Quito",
        coordenadas: { latitud: -0.181, longitud: -78.484 },
        propietarioId: "prop-demo",
        contactoPropietario: {
          nombreCompleto: "Elena Vásquez",
          telefono: "+593 99 412 8890",
          correoElectronico: "elena.vasquez@espacio.ec",
        },
        banoPropio: true,
        amenidades: ["Baño privado", "Dimensiones verificables"],
        imagenesUrl: [],
        dimensionReferencial: dimension,
        croquisReferencial: croquis,
        verificacionAnunciante: {
          propietarioId: "prop-demo",
          documentoIdentidad: "1718456920",
          identidadComprobada: true,
          esPublicidadComercialExterna: esSpamPrueba,
        },
        codigoQR: { token: `ESP-${nuevoId.slice(-4)}`, urlDirecta: `/?inmueble=${nuevoId}` },
      });
      agendaRepository.guardarFranja(
        new FranjaHoraria({
          id: `fr-${Date.now()}`,
          inmuebleId: nuevoId,
          fechaIso: "2026-11-30",
          horaInicio: "10:00",
          horaFin: "11:00",
          bloqueada: false,
        })
      );
      setInmuebles(inmuebleRepository.obtenerTodos());
      setFranjas(agendaRepository.obtenerTodasLasFranjas());
      setNuevoTitulo("");
      setAlertaDominio({
        tipo: "ok",
        mensaje:
          "Inmueble publicado con DimensionReferencial, CroquisReferencial y FranjaHoraria (CU-01).",
      });
    } catch (err) {
      mostrarErrorDominio(err);
    }
  };

  const handleAuditarAdmin = (inmueble: Inmueble, accion: "VERIFICAR" | "PAUSAR_SPAM") => {
    try {
      verificarInmuebleUseCase.ejecutar({
        inmuebleId: inmueble.id,
        rolEjecutor: rolActual,
        accion,
        motivo:
          accion === "PAUSAR_SPAM"
            ? "Bloqueado por filtro anti-publicidad comercial externa (RN-09)."
            : undefined,
      });
      setInmuebles(inmuebleRepository.obtenerTodos());
      setAlertaDominio({
        tipo: "ok",
        mensaje:
          accion === "VERIFICAR"
            ? `Inmueble "${inmueble.titulo}" marcado como VERIFICADO por Administrador (RN-07).`
            : `Publicación "${inmueble.titulo}" pausada por auditoría (RN-09).`,
      });
    } catch (err) {
      mostrarErrorDominio(err);
    }
  };

  const handleBuscarPorQr = () => {
    const token = qrInput.trim().toUpperCase();
    const encontrado = inmuebles.find(
      (i) => i.codigoQR.token.toUpperCase() === token || i.id === qrInput.trim()
    );
    if (encontrado) {
      setFichaSeleccionadaId(encontrado.id);
      setMostrarQrModal(false);
      setRolActual("ARRENDATARIO");
      setPasoActual("FICHA");
      setAlertaDominio({
        tipo: "ok",
        mensaje: `CodigoQR ${encontrado.codigoQR.token} escaneado: FichaInmueble cargada directamente.`,
      });
    } else {
      setAlertaDominio({
        tipo: "error",
        mensaje: "CodigoQR no encontrado. Prueba con ESP-CAR-01 o ESP-INA-02.",
      });
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FA] pb-16">
      <EspacioHeader
        rolActual={rolActual}
        pasoActual={pasoActual}
        textoBusqueda={textoBusqueda}
        cantidadComparar={compararIds.length}
        onCambiarRol={setRolActual}
        onCambiarPaso={setPasoActual}
        onBuscarGlobal={(texto) => {
          setTextoBusqueda(texto);
          setRolActual("ARRENDATARIO");
          setPasoActual("BUSQUEDA");
          setPagina(1);
        }}
        onAbrirQrModal={() => setMostrarQrModal(true)}
      />

      <main className="mx-auto max-w-7xl px-4 pt-6">
        {alertaDominio && (
          <div
            className={`mb-4 flex items-start justify-between gap-3 rounded-xl border p-3.5 text-xs shadow-xs ${
              alertaDominio.tipo === "ok"
                ? "border-[#20A69A]/40 bg-[#20A69A]/10 text-[#17324D]"
                : "border-[#E67E22]/50 bg-[#E67E22]/10 text-[#17324D]"
            }`}
          >
            <div className="flex items-start gap-2">
              {alertaDominio.tipo === "ok" ? (
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#20A69A]" />
              ) : (
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#E67E22]" />
              )}
              <span className="font-medium">{alertaDominio.mensaje}</span>
            </div>
            <button onClick={() => setAlertaDominio(null)} aria-label="Cerrar alerta">
              <X className="h-4 w-4 text-[#6C7A89]" />
            </button>
          </div>
        )}

        {rolActual === "ARRENDATARIO" && pasoActual === "BUSQUEDA" && (
          <BusquedaCatalogoView
            resultadoBusqueda={resultadoBusqueda}
            compararIds={compararIds}
            tipoFiltro={tipoFiltro}
            precioMaximo={precioMaximo}
            areaMinima={areaMinima}
            anchoMinimo={anchoMinimo}
            largoMinimo={largoMinimo}
            radioMetros={radioMetros}
            soloBanoPropio={soloBanoPropio}
            soloVerificados={soloVerificados}
            onCambiarTipo={setTipoFiltro}
            onCambiarPrecioMaximo={setPrecioMaximo}
            onCambiarAreaMinima={setAreaMinima}
            onCambiarAnchoMinimo={setAnchoMinimo}
            onCambiarLargoMinimo={setLargoMinimo}
            onCambiarRadioMetros={setRadioMetros}
            onCambiarSoloBanoPropio={setSoloBanoPropio}
            onCambiarSoloVerificados={setSoloVerificados}
            onReiniciarFiltros={() => {
              setTextoBusqueda("");
              setTipoFiltro("TODOS");
              setPrecioMaximo(650);
              setAreaMinima(40);
              setAnchoMinimo(4);
              setLargoMinimo(6);
              setSoloBanoPropio(false);
              setSoloVerificados(false);
            }}
            onAbrirFicha={(id) => {
              setFichaSeleccionadaId(id);
              setPasoActual("FICHA");
            }}
            onToggleComparar={toggleComparar}
            onIrAComparar={() => setPasoActual("COMPARAR")}
          />
        )}

        {rolActual === "ARRENDATARIO" && pasoActual === "FICHA" && fichaSeleccionada && (
          <FichaInmuebleView
            fichaSeleccionada={fichaSeleccionada}
            franjasFicha={franjasFicha}
            solicitudesArrendatario={solicitudesArrendatarioActual}
            inmuebles={inmuebles}
            agendaService={agendaService}
            onIrAEncaje={() => setPasoActual("ENCAJE")}
            onSolicitarVisita={handleSolicitarVisita}
          />
        )}

        {rolActual === "ARRENDATARIO" && pasoActual === "ENCAJE" && fichaSeleccionada && (
          <EncajeEspacialView
            fichaSeleccionada={fichaSeleccionada}
            equipoLargoM={equipoLargoM}
            equipoAnchoM={equipoAnchoM}
            incluirHolgura={incluirHolgura}
            evaluacionEncaje={evaluacionEncaje}
            onCambiarLargo={setEquipoLargoM}
            onCambiarAncho={setEquipoAnchoM}
            onCambiarHolgura={setIncluirHolgura}
            onIrAComparar={() => setPasoActual("COMPARAR")}
            onIrAFicha={() => setPasoActual("FICHA")}
          />
        )}

        {rolActual === "ARRENDATARIO" && pasoActual === "COMPARAR" && (
          <CompararView
            parComparacion={parComparacion}
            resultadoComparacion={resultadoComparacion}
            onAbrirModalDetalle={() => setMostrarComparadorModal(true)}
          />
        )}

        {rolActual === "PROPIETARIO" && (
          <PropietarioPanelView
            nuevoTitulo={nuevoTitulo}
            nuevoSector={nuevoSector}
            nuevoTipo={nuevoTipo}
            nuevoCanon={nuevoCanon}
            nuevaArea={nuevaArea}
            nuevoLargo={nuevoLargo}
            nuevoAncho={nuevoAncho}
            esSpamPrueba={esSpamPrueba}
            solicitudesPropietario={solicitudesPropietarioActual}
            inmuebles={inmuebles}
            franjas={franjas}
            onCambiarTitulo={setNuevoTitulo}
            onCambiarSector={setNuevoSector}
            onCambiarTipo={setNuevoTipo}
            onCambiarCanon={setNuevoCanon}
            onCambiarArea={setNuevaArea}
            onCambiarLargo={setNuevoLargo}
            onCambiarAncho={setNuevoAncho}
            onCambiarSpamPrueba={setEsSpamPrueba}
            onPublicar={handlePublicarInmueble}
            onConfirmarVisita={handleConfirmarVisita}
          />
        )}

        {rolActual === "ADMINISTRADOR" && (
          <AdministradorPanelView
            inmuebles={inmuebles}
            onVerificar={(inm) => handleAuditarAdmin(inm, "VERIFICAR")}
            onPausarSpam={(inm) => handleAuditarAdmin(inm, "PAUSAR_SPAM")}
          />
        )}
      </main>

      {mostrarComparadorModal && parComparacion && (
        <ComparadorModal
          inmuebleA={parComparacion.a}
          inmuebleB={parComparacion.b}
          onCerrar={() => setMostrarComparadorModal(false)}
        />
      )}

      {mostrarQrModal && (
        <CodigoQrModal
          qrInput={qrInput}
          onCambiarQrInput={setQrInput}
          onBuscarPorQr={handleBuscarPorQr}
          onCerrar={() => setMostrarQrModal(false)}
        />
      )}
    </div>
  );
}
