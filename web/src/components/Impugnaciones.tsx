"use client";

import { useCallback, useEffect, useState } from "react";
import type { Dignidad } from "@/lib/tipos";
import {
  ESTADOS,
  type Estado,
  type Impugnacion,
  MOTIVOS,
} from "@/lib/impugnaciones";
import { nombreCorto } from "@/lib/colores";
import { fmtNumero } from "@/lib/formato";

type Props = {
  dignidad: Dignidad;
  /** Número de la que se acaba de registrar, para avisarlo. */
  registrada: number | null;
  onNueva: () => void;
  onElegir: (id: string) => void;
};

const COLOR_ESTADO: Record<Estado, string> = {
  PENDIENTE: "border-stone-300 bg-stone-100 text-stone-700",
  EN_REVISION: "border-amber-300 bg-amber-50 text-amber-900",
  ACEPTADA: "border-emerald-300 bg-emerald-50 text-emerald-900",
  RECHAZADA: "border-red-300 bg-red-50 text-red-900",
};

const FECHA = new Intl.DateTimeFormat("es-EC", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "America/Guayaquil",
});

export default function Impugnaciones({
  dignidad,
  registrada,
  onNueva,
  onElegir,
}: Props) {
  const [todas, setTodas] = useState<Impugnacion[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estado, setEstado] = useState<Estado | "">("");

  const cargar = useCallback(async () => {
    try {
      const respuesta = await fetch("api/impugnaciones");
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.error);
      setTodas(datos as Impugnacion[]);
      setError(null);
    } catch (e) {
      setError(
        (e instanceof Error && e.message) || "No se pudieron leer las impugnaciones."
      );
    }
  }, []);

  useEffect(() => {
    // la consulta es asincrona: el estado cambia al llegar la respuesta
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void cargar();
  }, [cargar]);

  const delCargo = (todas ?? []).filter((i) => i.dignidad === dignidad);
  const visibles = delCargo.filter((i) => !estado || i.estado === estado);
  const cargo = dignidad === "ALCALDE" ? "alcaldes" : "prefectos";

  return (
    <div className="flex h-full flex-col">
      <div className="shrink-0 border-b border-stone-200 p-3">
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs font-semibold text-stone-800">
            Registradas ({todas ? delCargo.length : "…"})
          </p>
          <button
            onClick={onNueva}
            className="rounded-md bg-stone-800 px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-stone-700"
          >
            Nueva impugnación
          </button>
        </div>
        <p className="mt-1.5 text-[11px] text-stone-600">
          Para registrar, elige un territorio en el mapa y pulsa Impugnar este resultado. No es un trámite oficial ni reemplaza la
          impugnación ante la autoridad electoral.
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {registrada !== null && (
          <p
            role="status"
            className="m-3 mb-0 rounded-lg border border-emerald-300 bg-emerald-50 p-2 text-xs text-emerald-900"
          >
            Impugnación n.º {registrada} registrada.
          </p>
        )}
        {error ? (
          <div className="m-3 space-y-2 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-900">
            <p>{error}</p>
            <button
              onClick={() => void cargar()}
              className="rounded-md border border-red-300 bg-white px-2 py-1 font-medium"
            >
              Reintentar
            </button>
          </div>
        ) : !todas ? (
          <p className="p-6 text-center text-xs text-stone-500">Cargando…</p>
        ) : (
          <>
            <div className="flex flex-wrap gap-1 p-3 pb-1">
              {(Object.keys(ESTADOS) as Estado[]).map((clave) => (
                <button
                  key={clave}
                  onClick={() => setEstado(estado === clave ? "" : clave)}
                  aria-pressed={estado === clave}
                  className={`rounded-full border px-2 py-0.5 text-[11px] ${COLOR_ESTADO[clave]} ${
                    estado === clave ? "ring-2 ring-stone-700" : ""
                  }`}
                >
                  {ESTADOS[clave]}{" "}
                  <strong className="tabular-nums">
                    {delCargo.filter((i) => i.estado === clave).length}
                  </strong>
                </button>
              ))}
            </div>
            {visibles.length === 0 ? (
              <p className="p-6 text-center text-xs text-stone-500">
                {delCargo.length === 0
                  ? `Todavía no hay impugnaciones de ${cargo}.`
                  : "Ninguna impugnación con ese estado."}
              </p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {visibles.map((i) => (
                  <Ficha key={i.id} impugnacion={i} onElegir={onElegir} />
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}

function Ficha({
  impugnacion: i,
  onElegir,
}: {
  impugnacion: Impugnacion;
  onElegir: (id: string) => void;
}) {
  const diferencia =
    i.votos_reclamados != null && i.votos_publicados != null
      ? i.votos_reclamados - i.votos_publicados
      : null;

  return (
    <li className="space-y-1.5 p-3 text-xs">
      <div className="flex items-start justify-between gap-2">
        <button
          onClick={() => onElegir(i.territorio_id)}
          title="Ver en el mapa"
          className="text-left font-semibold text-stone-900 hover:underline"
        >
          {i.territorio}
          {i.provincia && i.provincia !== i.territorio ? `, ${i.provincia}` : ""}
        </button>
        <span
          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${COLOR_ESTADO[i.estado]}`}
        >
          {ESTADOS[i.estado]}
        </span>
      </div>
      <p className="text-stone-700">
        <span className="font-medium">{MOTIVOS[i.motivo]}</span>
        {i.acta ? ` · Acta ${i.acta}` : ""}
      </p>
      <p className="text-[11px] text-stone-600">
        {i.candidato
          ? `${i.candidato} · ${nombreCorto(i.organizacion ?? "")}`
          : "Todo el resultado del territorio"}
      </p>
      {diferencia != null && (
        <p className="text-[11px] tabular-nums text-stone-700">
          CNE: {fmtNumero(i.votos_publicados)} · Reclamados:{" "}
          {fmtNumero(i.votos_reclamados)} · Diferencia: {diferencia > 0 ? "+" : ""}
          {fmtNumero(diferencia)}
        </p>
      )}
      <p className="whitespace-pre-line break-words text-stone-700">{i.descripcion}</p>
      {i.resolucion && (
        <p className="whitespace-pre-line break-words rounded-md bg-stone-100 p-2 text-stone-800">
          <strong>Resolución:</strong> {i.resolucion}
        </p>
      )}
      <p className="text-[10px] text-stone-500">
        N.º {i.id} · {FECHA.format(new Date(i.creado_en))}
        {i.evidencia_url && (
          <>
            {" · "}
            <a
              href={i.evidencia_url}
              target="_blank"
              rel="noopener noreferrer nofollow"
              className="underline"
            >
              Ver evidencia
            </a>
          </>
        )}
      </p>
    </li>
  );
}
