"use client";

import { useMemo, useState } from "react";
import type { Dignidad, Territorio } from "@/lib/tipos";
import { colorOrganizacion, nombreCorto } from "@/lib/colores";
import {
  actasPendientes,
  descargarCsv,
  fmtNumero,
  fmtPorcentaje,
  fmtPuntos,
  margenDe,
  normalizar,
  UMBRAL_PENDIENTES,
} from "@/lib/formato";

type Props = {
  territorios: Territorio[];
  dignidad: Dignidad;
  onElegir: (id: string) => void;
};

type Orden = "votos" | "porcentaje" | "margen" | "renidos" | "nombre";

const CONTROL =
  "min-w-0 rounded-md border border-stone-300 bg-white px-2 py-1 text-[11px] text-stone-700";

export default function TablaTop({ territorios, dignidad, onElegir }: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<Orden>("votos");
  const [provincia, setProvincia] = useState("");
  const [organizacion, setOrganizacion] = useState("");
  const [limite, setLimite] = useState(10);

  const esAlcalde = dignidad === "ALCALDE";

  const provincias = useMemo(
    () => unicos(territorios.map((t) => t.PROVINCIA)),
    [territorios]
  );
  const organizaciones = useMemo(
    () => unicos(territorios.map((t) => t.ORGANIZACION_1)),
    [territorios]
  );

  const filas = useMemo(() => {
    const q = normalizar(busqueda);
    return territorios
      .filter(
        (t) =>
          (!provincia || t.PROVINCIA === provincia) &&
          (!organizacion || t.ORGANIZACION_1 === organizacion) &&
          (!q ||
            [t.TERRITORIO, t.PROVINCIA, t.ORGANIZACION_1, t.CANDIDATO_1].some((v) =>
              normalizar(v ?? "").includes(q)
            ))
      )
      .map((t) => ({ t, margen: margenDe(t) }))
      .sort((a, b) => {
        switch (orden) {
          case "nombre":
            return a.t.TERRITORIO.localeCompare(b.t.TERRITORIO, "es");
          case "porcentaje":
            return (b.t.PORC_1 ?? 0) - (a.t.PORC_1 ?? 0);
          case "margen":
            return (b.margen ?? -1) - (a.margen ?? -1);
          case "renidos":
            return (a.margen ?? 999) - (b.margen ?? 999);
          default:
            return (b.t.VOTOS_1 ?? 0) - (a.t.VOTOS_1 ?? 0);
        }
      });
  }, [territorios, busqueda, orden, provincia, organizacion]);

  const visibles = limite ? filas.slice(0, limite) : filas;

  function descargar() {
    descargarCsv(`top_${esAlcalde ? "alcaldes" : "prefectos"}_2026.csv`, [
      [
        "Puesto", "Territorio", "Provincia", "Ganador", "Organizacion", "Votos",
        "Porcentaje", "Segundo", "Organizacion segundo", "Votos segundo",
        "Porcentaje segundo", "Margen pp", "Participacion", "Actas pendientes %",
      ],
      ...visibles.map(({ t, margen }, i) => [
        i + 1, t.TERRITORIO, t.PROVINCIA ?? "", t.CANDIDATO_1 ?? "",
        t.ORGANIZACION_1 ?? "", t.VOTOS_1 ?? "", t.PORC_1 ?? "",
        t.CANDIDATO_2 ?? "", t.ORGANIZACION_2 ?? "", t.VOTOS_2 ?? "",
        t.PORC_2 ?? "", margen ?? "", t.PARTICIPACION ?? "", actasPendientes(t),
      ]),
    ]);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-stone-200 p-3">
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar"
          placeholder={`Buscar ${esAlcalde ? "cantón, " : ""}provincia, candidato u organización…`}
          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none placeholder:text-stone-500 focus:border-stone-500"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Ordenar por"
            value={orden}
            onChange={(e) => setOrden(e.target.value as Orden)}
            className={CONTROL}
          >
            <option value="votos">Más votos</option>
            <option value="porcentaje">Mayor porcentaje</option>
            <option value="margen">Mayor margen</option>
            <option value="renidos">Más reñidos</option>
            <option value="nombre">Nombre (A-Z)</option>
          </select>
          <select
            aria-label="Cantidad de filas"
            value={limite}
            onChange={(e) => setLimite(Number(e.target.value))}
            className={CONTROL}
          >
            <option value={10}>Top 10</option>
            <option value={25}>Top 25</option>
            <option value={50}>Top 50</option>
            <option value={0}>Todos</option>
          </select>
          {esAlcalde && (
            <select
              aria-label="Filtrar por provincia"
              value={provincia}
              onChange={(e) => setProvincia(e.target.value)}
              className={CONTROL}
            >
              <option value="">Todas las provincias</option>
              {provincias.map((p) => (
                <option key={p}>{p}</option>
              ))}
            </select>
          )}
          <select
            aria-label="Filtrar por organización ganadora"
            value={organizacion}
            onChange={(e) => setOrganizacion(e.target.value)}
            className={`${CONTROL} ${esAlcalde ? "" : "col-span-2"}`}
          >
            <option value="">Todas las organizaciones</option>
            {organizaciones.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600">
          <span>
            {visibles.length} de {filas.length} {esAlcalde ? "cantones" : "provincias"}
          </span>
          <button
            onClick={descargar}
            className="rounded-md border border-stone-300 px-2 py-1 font-medium text-stone-700 hover:bg-stone-100"
          >
            Descargar CSV
          </button>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full table-fixed text-xs">
          <thead className="sticky top-0 z-10 bg-stone-50 text-[11px] text-stone-600">
            <tr>
              <th className="w-8 py-2 pl-3 text-left font-medium">#</th>
              <th className="w-[30%] px-2 py-2 text-left font-medium">
                {esAlcalde ? "Cantón" : "Provincia"}
              </th>
              <th className="px-2 py-2 text-left font-medium">Ganador</th>
              <th className="w-[4.75rem] py-2 pl-1 pr-3 text-right font-medium">Votos</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {visibles.map(({ t, margen }, i) => (
              <tr
                key={t.ID}
                onClick={() => onElegir(t.ID)}
                className="cursor-pointer align-top hover:bg-amber-50"
              >
                <td className="py-2 pl-3 tabular-nums text-stone-500">{i + 1}</td>
                <td className="px-2 py-2">
                  <button className="text-left font-medium text-stone-800">
                    {t.TERRITORIO}
                  </button>
                  {esAlcalde && (
                    <p className="text-[10px] text-stone-500">{t.PROVINCIA}</p>
                  )}
                  {actasPendientes(t) >= UMBRAL_PENDIENTES && (
                    <p className="text-[10px] font-medium text-amber-800">
                      ⚠ {fmtPorcentaje(actasPendientes(t))} de actas pendientes
                    </p>
                  )}
                </td>
                <td className="px-2 py-2">
                  <p className="text-stone-800">{t.CANDIDATO_1 ?? "—"}</p>
                  <p
                    className="flex items-center gap-1 text-[10px] text-stone-500"
                    title={t.ORGANIZACION_1 ?? ""}
                  >
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ background: colorOrganizacion(t.ORGANIZACION_1 ?? "") }}
                    />
                    <span className="truncate">{nombreCorto(t.ORGANIZACION_1 ?? "")}</span>
                  </p>
                </td>
                <td className="py-2 pl-1 pr-3 text-right tabular-nums">
                  <p className="font-medium text-stone-800">{fmtNumero(t.VOTOS_1)}</p>
                  <p className="text-[10px] text-stone-600">{fmtPorcentaje(t.PORC_1)}</p>
                  <p className="text-[10px] text-stone-500" title="Margen sobre el segundo">
                    +{fmtPuntos(margen)}
                  </p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {visibles.length === 0 && (
          <p className="p-6 text-center text-xs text-stone-500">
            Ningún territorio coincide con los filtros.
          </p>
        )}
      </div>
    </div>
  );
}

function unicos(valores: (string | null)[]): string[] {
  return [...new Set(valores.filter((v): v is string => !!v))].sort((a, b) =>
    a.localeCompare(b, "es")
  );
}
