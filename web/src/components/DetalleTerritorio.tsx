"use client";

import type { Dignidad, Resultado, Territorio } from "@/lib/tipos";
import { colorOrganizacion } from "@/lib/colores";
import {
  actasPendientes,
  fmtNumero,
  fmtPuntos,
  fmtPorcentaje,
  margenDe,
  UMBRAL_PENDIENTES,
} from "@/lib/formato";

type Props = {
  territorio: Territorio | null;
  resultados: Resultado[];
  dignidad: Dignidad;
  conPoligono: boolean;
  onImpugnar: (id: string) => void;
};

export default function DetalleTerritorio({
  territorio,
  resultados,
  dignidad,
  conPoligono,
  onImpugnar,
}: Props) {
  if (!territorio) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-2 p-8 text-center">
        <p className="text-sm font-medium text-stone-700">
          Toca un territorio en el mapa
        </p>
        <p className="max-w-xs text-xs text-stone-500">
          Verás el ganador, el detalle de votos y el avance del escrutinio.
          También puedes elegirlo desde la pestaña{" "}
          <span className="font-medium">Top</span>.
        </p>
      </div>
    );
  }

  const margen = margenDe(territorio);
  const pendientes = actasPendientes(territorio);

  const candidatos = resultados
    .filter((r) => r.ID === territorio.ID)
    .sort((a, b) => a.PUESTO - b.PUESTO);

  const ambito =
    dignidad === "ALCALDE"
      ? ["Cantón", territorio.PROVINCIA].filter(Boolean).join(" · ")
      : "Provincia";

  return (
    <div className="space-y-4 p-4">
      <div>
        <div className="flex items-start justify-between gap-2">
          <h2 className="text-lg font-semibold leading-tight text-stone-900">
            {territorio.TERRITORIO}
          </h2>
          {!conPoligono && (
            <span className="shrink-0 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-medium text-amber-800">
              sin polígono
            </span>
          )}
        </div>
        <p className="text-xs text-stone-500">{ambito}</p>
      </div>

      {pendientes >= UMBRAL_PENDIENTES && (
        <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900">
          <strong>Resultado incompleto:</strong> está pendiente el{" "}
          {fmtPorcentaje(pendientes)} de las actas. El ganador puede cambiar y la
          participación aparece más baja de lo real.
        </p>
      )}

      {territorio.ORGANIZACION_1 ? (
        <div className="rounded-lg border border-stone-200 bg-stone-50 p-3">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-stone-500">
            Ganador
          </p>
          <p className="mt-1 text-sm font-semibold text-stone-900">
            {territorio.CANDIDATO_1}
          </p>
          <p className="flex items-center gap-1.5 text-xs text-stone-600">
            <span
              className="inline-block h-2 w-2 rounded-full"
              style={{ background: colorOrganizacion(territorio.ORGANIZACION_1) }}
            />
            {territorio.ORGANIZACION_1}
          </p>
          <div className="mt-2 flex items-baseline gap-3 tabular-nums">
            <span className="text-xl font-semibold text-stone-900">
              {fmtNumero(territorio.VOTOS_1)}
            </span>
            <span className="text-sm text-stone-600">
              {fmtPorcentaje(territorio.PORC_1)}
            </span>
            <span className="text-xs text-emerald-700">
              +{fmtPuntos(margen)} sobre el segundo
            </span>
          </div>

          <div className="mt-2 border-t border-stone-200 pt-2 text-xs text-stone-600">
            <p>
              2.º: {territorio.CANDIDATO_2 ?? "—"}{" "}
              <span className="text-stone-400">·</span>{" "}
              {territorio.ORGANIZACION_2 ?? "—"}
            </p>
            <p className="tabular-nums">
              {fmtNumero(territorio.VOTOS_2)} votos ·{" "}
              {fmtPorcentaje(territorio.PORC_2)}
            </p>
          </div>
        </div>
      ) : (
        <p className="rounded-lg border border-stone-200 bg-stone-50 p-3 text-xs text-stone-500">
          No hay resultados de {dignidad.toLowerCase()} para este territorio.
        </p>
      )}

      <button
        onClick={() => onImpugnar(territorio.ID)}
        className="w-full rounded-md bg-stone-800 px-3 py-2 text-xs font-medium text-white hover:bg-stone-700"
      >
        Impugnar este resultado
      </button>

      {candidatos.length > 0 && (
        <div>
          <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
            Votación ({candidatos.length} opciones)
          </p>
          <div className="overflow-hidden rounded-lg border border-stone-200">
            <table className="w-full table-fixed text-xs">
              <thead className="bg-stone-50 text-stone-500">
                <tr>
                  <th className="w-8 px-2 py-1.5 text-left font-medium">#</th>
                  <th className="px-2 py-1.5 text-left font-medium">Candidato</th>
                  <th className="w-16 px-2 py-1.5 text-right font-medium">Votos</th>
                  <th className="w-16 px-2 py-1.5 text-right font-medium">%</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {candidatos.map((c) => (
                  <tr key={`${c.ID}-${c.PUESTO}`} className="bg-white">
                    <td className="px-2 py-1.5 tabular-nums text-stone-400">
                      {c.PUESTO}
                    </td>
                    <td className="px-2 py-1.5">
                      <p className="font-medium text-stone-800">{c.CANDIDATO}</p>
                      <p className="flex items-center gap-1 text-[10px] text-stone-500">
                        <span
                          className="inline-block h-1.5 w-1.5 shrink-0 rounded-full"
                          style={{ background: colorOrganizacion(c.ORG) }}
                        />
                        <span className="truncate">{c.ORG}</span>
                      </p>
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-stone-700">
                      {fmtNumero(c.VOTOS)}
                    </td>
                    <td className="px-2 py-1.5 text-right tabular-nums text-stone-700">
                      {fmtPorcentaje(c.PORCENTAJE)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <div>
        <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500">
          Escrutinio
        </p>
        <dl className="grid grid-cols-2 gap-x-3 gap-y-1.5 text-xs">
          <Dato etiqueta="Votos válidos" valor={fmtNumero(territorio.VOTOS_VALIDOS)} />
          <Dato etiqueta="Nulos" valor={fmtNumero(territorio.NULOS)} />
          <Dato etiqueta="Blancos" valor={fmtNumero(territorio.BLANCOS)} />
          <Dato
            etiqueta="Participación"
            valor={fmtPorcentaje(territorio.PARTICIPACION)}
          />
          <Dato etiqueta="Sufragantes" valor={fmtNumero(territorio.SUFRAGANTES)} />
          <Dato etiqueta="Electores" valor={fmtNumero(territorio.ELECTORES)} />
          <Dato etiqueta="Actas válidas" valor={fmtNumero(territorio.ACTAS_VALIDAS)} />
          <Dato etiqueta="Actas con novedad" valor={fmtNumero(territorio.ACTAS_NOVEDAD)} />
          <Dato
            etiqueta="Actas pendientes"
            valor={fmtNumero(territorio.ACTAS_PENDIENTES)}
          />
        </dl>
        {territorio.CORTE_CNE && (
          <p className="mt-2 text-[10px] text-stone-400">
            Corte CNE: {territorio.CORTE_CNE}
          </p>
        )}
      </div>
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string }) {
  return (
    <div className="flex items-baseline justify-between gap-2 border-b border-stone-100 pb-1">
      <dt className="text-stone-500">{etiqueta}</dt>
      <dd className="tabular-nums font-medium text-stone-800">{valor}</dd>
    </div>
  );
}
