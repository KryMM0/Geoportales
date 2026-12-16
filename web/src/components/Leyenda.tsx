"use client";

import type { Organizacion } from "@/lib/tipos";
import {
  colorOrganizacion,
  colorResaltado,
  esPrincipal,
  nombreCorto,
  OTRAS,
} from "@/lib/colores";

export type ModoColor = "ganador" | "margen" | "participacion";

type Props = {
  modo: ModoColor;
  organizaciones: Organizacion[];
  sinPoligono: string[];
  resaltada: string | null;
  onResaltar: (organizacion: string | null) => void;
};

const ESCALAS = {
  margen: {
    titulo: "Margen sobre el segundo",
    desde: "#ecfdf5",
    hasta: "#047857",
    etiquetas: ["0", "20", "40+ pp"],
  },
  participacion: {
    titulo: "Participación",
    desde: "#eff6ff",
    hasta: "#1e40af",
    etiquetas: ["50", "70", "90 %"],
  },
};

export default function Leyenda({
  modo,
  organizaciones,
  sinPoligono,
  resaltada,
  onResaltar,
}: Props) {
  return (
    <div className="border-t border-stone-200 bg-white px-3 py-2 text-[11px] lg:w-44 lg:rounded-lg lg:border lg:bg-white/95 lg:p-2 lg:text-[10px] lg:shadow-sm">
      {modo === "ganador" ? (
        <Ganadores
          organizaciones={organizaciones}
          resaltada={resaltada}
          onResaltar={onResaltar}
        />
      ) : (
        <Escala {...ESCALAS[modo]} />
      )}
      {sinPoligono.length > 0 && (
        <p className="mt-1.5 border-t border-stone-100 pt-1 text-stone-500">
          Sin polígono: {sinPoligono.join(", ")}
        </p>
      )}
    </div>
  );
}

function Ganadores({
  organizaciones,
  resaltada,
  onResaltar,
}: Pick<Props, "organizaciones" | "resaltada" | "onResaltar">) {
  if (resaltada) {
    const o = organizaciones.find((x) => x.organizacion === resaltada);
    return (
      <>
        <Titulo>Organización resaltada</Titulo>
        <p className="flex items-start gap-1.5 text-stone-800">
          <Muestra color={colorResaltado(resaltada)} />
          <span>
            {nombreCorto(resaltada)}: ganó {o?.victorias ?? 0} de {o?.territorios ?? 0}{" "}
            territorios donde compitió
          </span>
        </p>
        <button
          onClick={() => onResaltar(null)}
          className="mt-1.5 w-full rounded border border-stone-300 py-0.5 text-stone-700 hover:bg-stone-100"
        >
          Ver todas
        </button>
      </>
    );
  }

  const ganadoras = organizaciones.filter((o) => o.victorias > 0);
  const principales = ganadoras.filter((o) => esPrincipal(o.organizacion));
  const otras = ganadoras.filter((o) => !esPrincipal(o.organizacion));

  return (
    <>
      <Titulo>Organización ganadora</Titulo>
      <ul className="grid grid-cols-2 gap-x-4 lg:block">
        {principales.map((o) => (
          <li key={o.organizacion}>
            <button
              onClick={() => onResaltar(o.organizacion)}
              title={`Resaltar ${o.organizacion}`}
              className="flex w-full items-center gap-1.5 rounded px-0.5 py-0.5 text-left hover:bg-stone-100"
            >
              <Muestra color={colorOrganizacion(o.organizacion)} />
              <span className="flex-1 text-stone-800">{nombreCorto(o.organizacion)}</span>
              <span className="tabular-nums text-stone-600">{o.victorias}</span>
            </button>
          </li>
        ))}
        <li className="flex items-center gap-1.5 px-0.5 py-0.5">
          <Muestra color={OTRAS} />
          <span className="flex-1 text-stone-800">Otras {otras.length}</span>
          <span className="tabular-nums text-stone-600">
            {otras.reduce((s, o) => s + o.victorias, 0)}
          </span>
        </li>
      </ul>
    </>
  );
}

function Escala({ titulo, desde, hasta, etiquetas }: (typeof ESCALAS)["margen"]) {
  return (
    <>
      <Titulo>{titulo}</Titulo>
      <div
        className="h-1.5 w-full rounded-full"
        style={{ background: `linear-gradient(to right, ${desde}, ${hasta})` }}
      />
      <div className="mt-0.5 flex justify-between tabular-nums text-stone-600">
        {etiquetas.map((e) => (
          <span key={e}>{e}</span>
        ))}
      </div>
    </>
  );
}

function Titulo({ children }: { children: string }) {
  return <p className="mb-1 font-semibold text-stone-600">{children}</p>;
}

function Muestra({ color }: { color: string }) {
  return (
    <span
      className="mt-px inline-block h-2.5 w-2.5 shrink-0 rounded-sm"
      style={{ background: color }}
    />
  );
}
