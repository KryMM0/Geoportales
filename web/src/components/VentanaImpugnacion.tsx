"use client";

import { type ReactNode, useEffect, useRef } from "react";
import type { Dignidad, Territorio } from "@/lib/tipos";
import { nombreCorto } from "@/lib/colores";
import { fmtNumero, fmtPorcentaje } from "@/lib/formato";

type Props = {
  abierta: boolean;
  onCerrar: () => void;
  dignidad: Dignidad;
  territorio: Territorio | null;
  children: ReactNode;
};

/** Ventana emergente del formulario. Se oculta al cerrar, sin borrar lo escrito. */
export default function VentanaImpugnacion({
  abierta,
  onCerrar,
  dignidad,
  territorio,
  children,
}: Props) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const ventana = ref.current;
    if (!ventana) return;
    if (abierta && !ventana.open) ventana.showModal();
    if (!abierta && ventana.open) ventana.close();
  }, [abierta]);

  const cargo = dignidad === "ALCALDE" ? "Alcaldía" : "Prefectura";

  return (
    <dialog
      ref={ref}
      onClose={onCerrar}
      onMouseDown={(e) => {
        // tocar fuera de la ventana la cierra
        if (e.target === e.currentTarget) onCerrar();
      }}
      aria-labelledby="titulo-impugnacion"
      className="m-auto w-[calc(100%-1.5rem)] max-w-md rounded-xl border border-stone-200 bg-white p-0 text-stone-800 shadow-xl backdrop:bg-stone-900/40"
    >
      <div className="flex max-h-[calc(100dvh-1.5rem)] flex-col">
        <div className="flex shrink-0 items-start justify-between gap-3 border-b border-stone-200 p-3">
          <div className="min-w-0">
            <p className="text-[11px] text-stone-500">Impugnar resultado · {cargo}</p>
            <h2
              id="titulo-impugnacion"
              className="text-sm font-semibold text-stone-900"
            >
              {territorio ? territorio.TERRITORIO : "Nueva impugnación"}
              {dignidad === "ALCALDE" && territorio?.PROVINCIA && (
                <span className="font-normal text-stone-500">
                  {" "}
                  · {territorio.PROVINCIA}
                </span>
              )}
            </h2>
            {territorio?.CANDIDATO_1 && (
              <p className="mt-0.5 text-[11px] text-stone-600">
                Ganador: {territorio.CANDIDATO_1} (
                {nombreCorto(territorio.ORGANIZACION_1 ?? "")}) ·{" "}
                {fmtNumero(territorio.VOTOS_1)} votos ·{" "}
                {fmtPorcentaje(territorio.PORC_1)}
              </p>
            )}
          </div>
          <button
            type="button"
            onClick={onCerrar}
            aria-label="Cerrar"
            className="-mr-1 -mt-1 shrink-0 rounded-md px-2.5 py-1 text-lg leading-none text-stone-500 hover:bg-stone-100 hover:text-stone-900"
          >
            ×
          </button>
        </div>
        <div className="min-h-0 flex-1 overflow-auto">{children}</div>
        <p className="shrink-0 border-t border-stone-200 px-3 py-2 text-[10px] text-stone-500">
          Registro ciudadano. No es un trámite oficial ni reemplaza la impugnación ante
          la autoridad electoral.
        </p>
      </div>
    </dialog>
  );
}
