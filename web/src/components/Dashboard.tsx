"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Datos, Dignidad, Organizacion, Territorio } from "@/lib/tipos";
import { cargarDatos } from "@/lib/cargar";
import {
  ATENUADO,
  colorOrganizacion,
  colorPorMargen,
  colorPorParticipacion,
  colorResaltado,
  nombreCorto,
  SIN_DATO,
} from "@/lib/colores";
import { fmtNumero, fmtPorcentaje, margenDe } from "@/lib/formato";
import Mapa from "@/components/Mapa";
import Leyenda, { type ModoColor } from "@/components/Leyenda";
import Indicadores from "@/components/Indicadores";
import DetalleTerritorio from "@/components/DetalleTerritorio";
import TablaTop from "@/components/TablaTop";
import FormularioImpugnacion from "@/components/FormularioImpugnacion";
import Impugnaciones from "@/components/Impugnaciones";
import MasVotados from "@/components/MasVotados";
import RankingOrganizaciones from "@/components/RankingOrganizaciones";
import VentanaImpugnacion from "@/components/VentanaImpugnacion";

const SIN_TERRITORIOS: Record<string, Territorio> = {};
const SIN_ORGANIZACIONES: Organizacion[] = [];

type Pestana = "territorio" | "top" | "organizaciones" | "masvotados" | "impugnaciones";

export default function Dashboard() {
  const [datos, setDatos] = useState<Datos | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dignidad, setDignidad] = useState<Dignidad>("ALCALDE");
  const [modo, setModo] = useState<ModoColor>("ganador");
  const [pestana, setPestana] = useState<Pestana>("top");
  const [seleccion, setSeleccion] = useState<string | null>(null);
  const [foco, setFoco] = useState<string | null>(null);
  const [resaltada, setResaltada] = useState<string | null>(null);
  // la pestaña consulta la base recién cuando se abre por primera vez
  const [impugnacionesAbierta, setImpugnacionesAbierta] = useState(false);
  const [registrada, setRegistrada] = useState<number | null>(null);
  const [ventana, setVentana] = useState(false);
  // `borrador` cambia para empezar un formulario en blanco
  const [formulario, setFormulario] = useState({ territorio: "", borrador: 0 });

  useEffect(() => {
    let vivo = true;
    cargarDatos()
      .then((d) => {
        if (vivo) setDatos(d);
      })
      .catch((e: Error) => {
        if (vivo) setError(e.message);
      });
    return () => {
      vivo = false;
    };
  }, []);

  const nivel = dignidad === "ALCALDE" ? "CANTON" : "PROVINCIA";
  const territorios = datos?.territorios[nivel] ?? SIN_TERRITORIOS;
  const geojson = datos
    ? dignidad === "ALCALDE"
      ? datos.cantones
      : datos.provincias
    : null;

  const lista = useMemo(() => Object.values(territorios), [territorios]);

  const conPoligono = useMemo(() => {
    const ids = new Set<string>();
    for (const f of geojson?.features ?? []) {
      ids.add(String(f.properties?.ID));
    }
    return ids;
  }, [geojson]);

  const organizaciones = datos?.organizaciones[dignidad].organizaciones ?? SIN_ORGANIZACIONES;
  const totalVotos = datos?.organizaciones[dignidad].votos_totales ?? 0;
  const seleccionado: Territorio | null = seleccion ? territorios[seleccion] ?? null : null;

  function cambiarDignidad(nueva: Dignidad) {
    if (nueva === dignidad) return;
    setDignidad(nueva);
    setSeleccion(null);
    setFoco(null);
    setResaltada(null);
    setFormulario((f) => ({ territorio: "", borrador: f.borrador + 1 }));
    setRegistrada(null);
  }

  function abrirPestana(clave: Pestana) {
    setPestana(clave);
    if (clave === "impugnaciones") setImpugnacionesAbierta(true);
  }

  /** Abre la ventana. Reabrir el mismo territorio conserva lo escrito. */
  function impugnar(id: string) {
    setFormulario((f) =>
      f.territorio === id ? f : { territorio: id, borrador: f.borrador + 1 }
    );
    setVentana(true);
  }

  function alRegistrar(numero: number) {
    setVentana(false);
    setRegistrada(numero);
    setFormulario((f) => ({ territorio: "", borrador: f.borrador + 1 }));
    abrirPestana("impugnaciones");
  }

  function elegirEn(destino: Dignidad, id: string) {
    cambiarDignidad(destino);
    elegir(id);
  }

  const resaltar = useCallback((organizacion: string | null) => {
    setResaltada(organizacion);
    if (organizacion) setModo("ganador");
  }, []);

  const elegir = useCallback((id: string) => {
    setSeleccion(id);
    setFoco(id);
    setPestana("territorio");
  }, []);

  const panel = useRef<HTMLElement>(null);
  const tocarMapa = useCallback(
    (id: string) => {
      elegir(id);
      // en pantallas angostas la ficha queda debajo del mapa
      if (!window.matchMedia("(min-width: 1024px)").matches) {
        panel.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    },
    [elegir]
  );

  const colorear = useCallback(
    (t: Territorio | undefined) => {
      if (!t) return SIN_DATO;
      if (modo === "ganador") {
        if (!t.ORGANIZACION_1) return SIN_DATO;
        if (resaltada) {
          return t.ORGANIZACION_1 === resaltada ? colorResaltado(resaltada) : ATENUADO;
        }
        return colorOrganizacion(t.ORGANIZACION_1);
      }
      if (modo === "margen") {
        return colorPorMargen(margenDe(t));
      }
      return colorPorParticipacion(t.PARTICIPACION);
    },
    [modo, resaltada]
  );

  const kpis = useMemo(() => {
    const votos = lista.reduce((s, t) => s + (t.VOTOS_VALIDOS ?? 0), 0);
    const sufragantes = lista.reduce((s, t) => s + (t.SUFRAGANTES ?? 0), 0);
    const electores = lista.reduce((s, t) => s + (t.ELECTORES ?? 0), 0);
    const participacion = electores ? (100 * sufragantes) / electores : null;
    const lider = organizaciones[0];
    return [
      {
        etiqueta: "Territorios",
        valor: fmtNumero(lista.length),
        detalle:
          dignidad === "ALCALDE" ? "cantones con resultados" : "provincias con resultados",
      },
      {
        etiqueta: "Votos válidos",
        valor: fmtNumero(votos),
        detalle: "suma de los territorios",
      },
      {
        etiqueta: "Participación",
        valor: fmtPorcentaje(participacion),
        detalle: "ponderada por electores",
      },
      {
        etiqueta: "Organización líder",
        valor: lider ? nombreCorto(lider.organizacion) : "—",
        detalle: lider
          ? `${lider.victorias} victorias · ${fmtPorcentaje(lider.porcentaje)} de los votos`
          : undefined,
        color: lider ? colorOrganizacion(lider.organizacion) : undefined,
      },
    ];
  }, [lista, organizaciones, dignidad]);

  if (error) {
    return (
      <main className="flex h-dvh items-center justify-center p-6">
        <div className="max-w-md space-y-2 rounded-xl border border-red-200 bg-red-50 p-5 text-sm">
          <p className="font-semibold text-red-800">No se pudieron cargar los datos</p>
          <p className="text-red-700">{error}</p>
          <p className="text-xs text-red-600">
            Revisa tu conexión y recarga la página.
          </p>
        </div>
      </main>
    );
  }

  if (!datos || !geojson) {
    return (
      <main className="flex h-dvh items-center justify-center">
        <p className="text-sm text-stone-500">Cargando resultados…</p>
      </main>
    );
  }

  const sinPoligono = lista
    .filter((t) => !conPoligono.has(t.ID))
    .map((t) => t.TERRITORIO);

  return (
    <div className="flex min-h-dvh flex-col bg-stone-100 lg:h-dvh">
      <header className="flex flex-wrap items-end justify-between gap-3 border-b border-stone-200 bg-white px-4 py-3">
        <div>
          <h1 className="text-base font-semibold leading-tight text-stone-900">
            {datos.meta.titulo}
          </h1>
          <p className="text-xs text-stone-500">{datos.meta.subtitulo}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-lg border border-stone-300 bg-white p-0.5 text-xs">
            {(
              [
                ["ALCALDE", "Alcaldes"],
                ["PREFECTO", "Prefectos"],
              ] as [Dignidad, string][]
            ).map(([clave, texto]) => (
              <button
                key={clave}
                onClick={() => cambiarDignidad(clave)}
                aria-pressed={dignidad === clave}
                className={`rounded-md px-3 py-1 font-medium ${
                  dignidad === clave
                    ? "bg-stone-800 text-white"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                {texto}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-1.5 text-[11px] text-stone-500">
            Colorear
            <select
              value={modo}
              onChange={(e) => setModo(e.target.value as ModoColor)}
              className="rounded-md border border-stone-300 bg-white px-2 py-1 text-xs text-stone-700 outline-none"
            >
              <option value="ganador">Ganador</option>
              <option value="margen">Margen</option>
              <option value="participacion">Participación</option>
            </select>
          </label>
        </div>
      </header>

      <Indicadores items={kpis} />

      <main className="flex min-h-0 flex-1 flex-col gap-3 p-3 lg:grid lg:grid-cols-[minmax(340px,440px)_1fr] lg:grid-rows-1">
        <section className="order-1 flex h-[62vh] min-h-[380px] flex-col overflow-hidden rounded-xl border border-stone-200 bg-white lg:order-2 lg:h-auto">
          <Mapa
            capaId={dignidad}
            geojson={geojson}
            territorios={territorios}
            colorear={colorear}
            seleccion={seleccion}
            onSeleccionar={tocarMapa}
            foco={foco}
            overlay={
              <Leyenda
                modo={modo}
                organizaciones={organizaciones}
                sinPoligono={sinPoligono}
                resaltada={resaltada}
                onResaltar={resaltar}
              />
            }
          />
        </section>

        <section
          ref={panel}
          className="order-2 flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-xl border border-stone-200 bg-white lg:order-1 lg:min-h-0">
          <div className="flex shrink-0 border-b border-stone-200 text-xs">
            {(
              [
                ["territorio", "Territorio"],
                ["top", "Top"],
                ["organizaciones", "Organizaciones"],
                ["masvotados", "Más votado"],
                ["impugnaciones", "Impugnaciones"],
              ] as [Pestana, string][]
            ).map(([clave, texto]) => (
              <button
                key={clave}
                onClick={() => abrirPestana(clave)}
                className={`flex-auto px-1 py-2 font-medium ${
                  pestana === clave
                    ? "border-b-2 border-stone-800 text-stone-900"
                    : "text-stone-500 hover:text-stone-800"
                }`}
              >
                {texto}
              </button>
            ))}
          </div>

          <div className="min-h-0 flex-1 overflow-hidden">
            {pestana === "territorio" && (
              <div className="h-full overflow-auto">
                <DetalleTerritorio
                  territorio={seleccionado}
                  resultados={datos.resultados[dignidad]}
                  dignidad={dignidad}
                  onImpugnar={impugnar}
                  conPoligono={
                    seleccionado ? conPoligono.has(seleccionado.ID) : true
                  }
                />
              </div>
            )}

            {/* ocultas, no desmontadas: conservan filtros al ver un territorio */}
            <div className="h-full" hidden={pestana !== "top"}>
              <TablaTop
                key={dignidad}
                territorios={lista}
                dignidad={dignidad}
                onElegir={elegir}
              />
            </div>

            <div className="h-full" hidden={pestana !== "organizaciones"}>
              <RankingOrganizaciones
                key={dignidad}
                dignidad={dignidad}
                resultados={datos.resultados[dignidad]}
                resaltada={resaltada}
                onResaltar={resaltar}
                organizaciones={organizaciones}
                totalVotos={totalVotos}
                onElegir={elegir}
              />
            </div>

            <div className="h-full" hidden={pestana !== "masvotados"}>
              <MasVotados territorios={datos.territorios} onElegir={elegirEn} />
            </div>

            {impugnacionesAbierta && (
              <div className="h-full" hidden={pestana !== "impugnaciones"}>
                <Impugnaciones
                  // al registrar una nueva se vuelve a consultar la lista
                  key={`${dignidad}-${registrada}`}
                  dignidad={dignidad}
                  registrada={registrada}
                  onNueva={() => impugnar(seleccionado?.ID ?? "")}
                  onElegir={elegir}
                />
              </div>
            )}
          </div>
        </section>
      </main>

      <VentanaImpugnacion
        abierta={ventana}
        onCerrar={() => setVentana(false)}
        dignidad={dignidad}
        territorio={territorios[formulario.territorio] ?? null}
      >
        <FormularioImpugnacion
          key={formulario.borrador}
          dignidad={dignidad}
          territorios={lista}
          resultados={datos.resultados[dignidad]}
          territorioId={formulario.territorio}
          onTerritorio={(id) => setFormulario((f) => ({ ...f, territorio: id }))}
          onRegistrada={alRegistrar}
        />
      </VentanaImpugnacion>

      <footer className="border-t border-stone-200 bg-white px-4 py-1.5 text-[10px] text-stone-500">
        Fuente: {datos.meta.fuente} · datos preliminares · corte{" "}
        {datos.meta.corte_cne[0] ?? "—"} · generado {datos.meta.generado.slice(0, 10)}
      </footer>
    </div>
  );
}
