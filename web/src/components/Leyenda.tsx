"use client";

import type { Organizacion } from "@/lib/tipos";
import { colorOrganizacion } from "@/lib/colores";

export type ModoColor = "ganador" | "margen" | "participacion";

type Props = {
  modo: ModoColor;
  organizaciones: Organizacion[];
  sinPoligono?: number;
};

const TOP = 5;

export default function Leyenda({ modo, organizaciones, sinPoligono }: Props) {
  if (modo === "ganador") {
    const top = [...organizaciones]
      .filter((o) => o.victorias > 0)
      .sort((a, b) => b.victorias - a.victorias)
      .slice(0, TOP);

    return (
      <div className="m-2 w-44 rounded-lg border border-stone-200 bg-white/95 p-2 shadow-sm backdrop-blur">
        <p className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-stone-500">
          Organización ganadora
        </p>
        <ul className="space-y-0.5">
          {top.map((o) => (
            <li key={o.organizacion} className="flex items-center gap-1 text-[9px]">
              <span
                className="inline-block h-2 w-2 shrink-0 rounded-sm"
                style={{ background: colorOrganizacion(o.organizacion) }}
              />
              <span className="min-w-0 flex-1 truncate text-stone-700">
                {o.organizacion}
              </span>
              <span className="tabular-nums text-stone-500">{o.victorias}</span>
            </li>
          ))}
        </ul>
        {sinPoligono ? (
          <p className="mt-1 border-t border-stone-100 pt-1 text-[9px] text-stone-500">
            {sinPoligono} sin polígono (exterior)
          </p>
        ) : null}
      </div>
    );
  }

  const escala =
    modo === "margen"
      ? {
          titulo: "Margen sobre el segundo",
          desde: "#ecfdf5",
          hasta: "#047857",
          etiquetas: ["0", "20", "40+ pp"],
        }
      : {
          titulo: "Participación",
          desde: "#eff6ff",
          hasta: "#1e40af",
          etiquetas: ["50", "70", "90 %"],
        };

  return (
    <div className="m-2 w-44 rounded-lg border border-stone-200 bg-white/95 p-2 shadow-sm backdrop-blur">
      <p className="mb-1 text-[9px] font-semibold uppercase tracking-wide text-stone-500">
        {escala.titulo}
      </p>
      <div
        className="h-1.5 w-full rounded-full"
        style={{
          background: `linear-gradient(to right, ${escala.desde}, ${escala.hasta})`,
        }}
      />
      <div className="mt-0.5 flex justify-between text-[9px] tabular-nums text-stone-500">
        {escala.etiquetas.map((e) => (
          <span key={e}>{e}</span>
        ))}
      </div>
    </div>
  );
}
