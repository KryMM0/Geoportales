"use client";

import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import type { FeatureCollection, Feature } from "geojson";
import type * as Leaflet from "leaflet";
import type { Territorio } from "@/lib/tipos";
import { SIN_DATO } from "@/lib/colores";
import { fmtNumero, fmtPorcentaje } from "@/lib/formato";
import { cargarLeaflet } from "@/lib/leaflet";

type Props = {
  capaId: string;
  geojson: FeatureCollection;
  territorios: Record<string, Territorio>;
  colorear: (t: Territorio | undefined) => string;
  seleccion: string | null;
  onSeleccionar: (id: string) => void;
  foco: string | null;
  overlay?: ReactNode;
};

export default function Mapa({
  capaId,
  geojson,
  territorios,
  colorear,
  seleccion,
  onSeleccionar,
  foco,
  overlay,
}: Props) {
  const contenedor = useRef<HTMLDivElement>(null);
  const mapa = useRef<Leaflet.Map | null>(null);
  const capa = useRef<Leaflet.GeoJSON | null>(null);
  const porId = useRef<Map<string, Leaflet.Path>>(new Map());
  const capaActual = useRef<string>("");
  const seleccionRef = useRef(seleccion);
  const focoRef = useRef(foco);
  const [listo, setListo] = useState(false);

  // los eventos de cada poligono leen la seleccion vigente, no la del montaje
  useEffect(() => {
    seleccionRef.current = seleccion;
    focoRef.current = foco;
  }, [seleccion, foco]);

  // Inicializacion del mapa (una vez)
  useEffect(() => {
    let cancelado = false;
    let observador: ResizeObserver | null = null;

    (async () => {
      const L = await cargarLeaflet();
      if (cancelado || !contenedor.current || mapa.current) return;

      const m = L.map(contenedor.current, {
        zoomControl: false,
        preferCanvas: true,
        zoomSnap: 0,
        minZoom: 5,
        maxZoom: 13,
      });
      L.control.zoom({ position: "bottomright" }).addTo(m);
      L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Light_Gray_Base/MapServer/tile/{z}/{y}/{x}",
        {
          attribution: "Tiles © Esri — Esri, DeLorme, NAVTEQ",
          maxZoom: 16,
        }
      ).addTo(m);
      m.setView([-1.4, -78.4], 6);

      mapa.current = m;
      setListo(true);

      // el contenedor puede medir 0 al montar: recalcular al primer frame
      requestAnimationFrame(() => m.invalidateSize());
      observador = new ResizeObserver(() => m.invalidateSize());
      observador.observe(contenedor.current);
    })();

    return () => {
      cancelado = true;
      observador?.disconnect();
      mapa.current?.remove();
      mapa.current = null;
      capa.current = null;
      porId.current = new Map();
      setListo(false);
    };
  }, []);

  // Capa de territorios
  useEffect(() => {
    let cancelado = false;
    let temporizador: ReturnType<typeof setTimeout> | null = null;

    (async () => {
      const L = await cargarLeaflet();
      const m = mapa.current;
      if (cancelado || !m) return;

      if (capa.current) {
        capa.current.eachLayer((l) => {
          (l as Leaflet.Path).closeTooltip();
        });
        m.removeLayer(capa.current);
      }
      porId.current = new Map();

      const crearTooltip = (id: string, nombre: string): HTMLElement => {
        const t = territorios[id];
        const div = document.createElement("div");
        div.className = "text-[12px] leading-snug";

        const titulo = document.createElement("strong");
        titulo.textContent = nombre;
        div.appendChild(titulo);

        if (t?.ORGANIZACION_1) {
          const linea = document.createElement("div");
          linea.textContent = `${t.CANDIDATO_1 ?? ""} · ${t.ORGANIZACION_1}`;
          div.appendChild(linea);

          const votos = document.createElement("div");
          votos.className = "text-stone-600";
          votos.textContent = `${fmtNumero(t.VOTOS_1)} votos · ${fmtPorcentaje(
            t.PORC_1
          )}`;
          div.appendChild(votos);

          const part = document.createElement("div");
          part.className = "text-stone-600";
          part.textContent = `Participación ${fmtPorcentaje(t.PARTICIPACION)}`;
          div.appendChild(part);
        } else {
          const sin = document.createElement("div");
          sin.className = "text-stone-500";
          sin.textContent = "Sin resultados para esta dignidad";
          div.appendChild(sin);
        }
        return div;
      };

      const geo = L.geoJSON(geojson, {
        style: (f) => {
          const id = String(f?.properties?.ID ?? "");
          const t = territorios[id];
          const elegido = id === seleccion;
          return {
            color: elegido ? "#1c1917" : "#78716c",
            weight: elegido ? 2.4 : 0.7,
            fillColor: t ? colorear(t) : SIN_DATO,
            fillOpacity: elegido ? 0.95 : 0.82,
          };
        },
        onEachFeature: (f, layer) => {
          const id = String(f.properties?.ID ?? "");
          const nombre = f.properties?.CANTON ?? f.properties?.PROVINCIA ?? id;
          const path = layer as Leaflet.Path;
          porId.current.set(id, path);

          path.bindTooltip(crearTooltip(id, nombre), { sticky: true });
          path.on("click", () => onSeleccionar(id));
          path.on("mouseover", () => {
            if (id !== seleccionRef.current) path.setStyle({ weight: 2, color: "#44403c" });
          });
          path.on("mouseout", () => {
            if (id !== seleccionRef.current) path.setStyle({ weight: 0.7, color: "#78716c" });
          });
        },
      }).addTo(m);

      capa.current = geo;

      // solo reencuadra al cambiar de capa, no al seleccionar
      if (capaActual.current !== capaId) {
        capaActual.current = capaId;
        // Galápagos estira el encuadre: se ajusta solo al continente
        const b = limitesZona(L, geojson, "continente");
        // si el cambio de capa viene con un territorio elegido, se va directo a él
        const elegido = focoRef.current
          ? (porId.current.get(focoRef.current) as Leaflet.Polygon | undefined)
          : undefined;
        const limites = elegido?.getBounds() ?? (b.isValid() ? b : geo.getBounds());
        const encuadrar = () => {
          m.invalidateSize();
          m.fitBounds(limites, elegido ? { padding: [24, 24], maxZoom: 10 } : { padding: [8, 8] });
        };
        encuadrar();
        requestAnimationFrame(encuadrar);
        // el contenedor termina de medirse después del primer pintado
        temporizador = setTimeout(encuadrar, 350);
      }
    })();

    return () => {
      cancelado = true;
      if (temporizador) clearTimeout(temporizador);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geojson, capaId, colorear, territorios, onSeleccionar, listo]);

  // Volver a estilo sin recrear la capa
  useEffect(() => {
    capa.current?.eachLayer((layer) => {
      const path = layer as Leaflet.Path & { feature?: Feature };
      const id = String(path.feature?.properties?.ID ?? "");
      const t = territorios[id];
      const elegido = id === seleccion;
      path.setStyle({
        color: elegido ? "#1c1917" : "#78716c",
        weight: elegido ? 2.4 : 0.7,
        fillColor: t ? colorear(t) : SIN_DATO,
        fillOpacity: elegido ? 0.95 : 0.82,
      });
      if (elegido) path.bringToFront();
    });
  }, [seleccion, colorear, territorios]);

  // Encuadre pedido desde la tabla
  useEffect(() => {
    if (!foco) return;
    const path = porId.current.get(foco);
    const m = mapa.current;
    if (path && m) {
      const limites = (path as Leaflet.Polygon).getBounds();
      if (limites.isValid()) {
        m.fitBounds(limites, { padding: [24, 24], maxZoom: 10 });
      }
    }
  }, [foco]);

  async function irA(zona: Zona) {
    const L = await cargarLeaflet();
    const limites = limitesZona(L, geojson, zona);
    if (limites.isValid()) mapa.current?.fitBounds(limites, { padding: [8, 8] });
  }

  return (
    <div className="relative flex h-full w-full flex-col">
      <div ref={contenedor} className="z-0 min-h-0 w-full flex-1" />
      <div className="absolute right-3 top-3 z-10 flex rounded-lg border border-stone-300 bg-white p-0.5 text-[11px] shadow-sm">
        <button
          onClick={() => irA("continente")}
          className="rounded-md px-2 py-1 text-stone-700 hover:bg-stone-100"
        >
          Continente
        </button>
        <button
          onClick={() => irA("galapagos")}
          className="rounded-md px-2 py-1 text-stone-700 hover:bg-stone-100"
        >
          Galápagos
        </button>
      </div>
      {overlay ? <div className="z-10 lg:absolute lg:bottom-3 lg:left-3">{overlay}</div> : null}
    </div>
  );
}

type Zona = "continente" | "galapagos";

function limitesZona(
  L: typeof import("leaflet"),
  fc: FeatureCollection,
  zona: Zona
): Leaflet.LatLngBounds {
  const limites = L.latLngBounds([]);
  for (const f of fc.features) {
    const esGalapagos = f.properties?.PROVINCIA === "GALAPAGOS";
    if (esGalapagos !== (zona === "galapagos")) continue;
    const g = f.geometry;
    if (!g) continue;
    const poligonos =
      g.type === "MultiPolygon"
        ? g.coordinates
        : g.type === "Polygon"
          ? [g.coordinates]
          : [];
    for (const poligono of poligonos) {
      for (const anillo of poligono) {
        for (const punto of anillo) {
          limites.extend([punto[1], punto[0]]);
        }
      }
    }
  }
  return limites;
}
