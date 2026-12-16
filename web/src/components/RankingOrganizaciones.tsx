"use client";

import { useMemo, useState } from "react";
import type { Organizacion } from "@/lib/tipos";
import { colorOrganizacion } from "@/lib/colores";
import { fmtNumero, fmtPorcentaje, normalizar } from "@/lib/formato";

type Props = {
  organizaciones: Organizacion[];
  totalVotos: number;
  onElegir: (id: string) => void;
};

type Orden = "victorias" | "votos" | "porcentaje";

export default function RankingOrganizaciones({
  organizaciones,
  totalVotos,
  onElegir,
}: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<Orden>("victorias");
  const [abierta, setAbierta] = useState<string | null>(null);

  const lista = useMemo(() => {
    const q = normalizar(busqueda);
    const filtrada = organizaciones.filter((o) =>
      q ? normalizar(o.organizacion).includes(q) : true
    );
    filtrada.sort((a, b) => {
      if (orden === "votos") return b.votos - a.votos;
      if (orden === "porcentaje") return b.porcentaje - a.porcentaje;
      return b.victorias - a.victorias || b.votos - a.votos;
    });
    return filtrada;
  }, [organizaciones, busqueda, orden]);

  const maximo = Math.max(1, ...lista.map((o) => o.votos));

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-stone-200 p-3">
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar organización…"
          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none placeholder:text-stone-400 focus:border-stone-500"
        />
        <div className="flex rounded-md border border-stone-300 p-0.5 text-[11px]">
          {(
            [
              ["victorias", "Victorias"],
              ["votos", "Votos"],
              ["porcentaje", "% del total"],
            ] as [Orden, string][]
          ).map(([clave, texto]) => (
            <button
              key={clave}
              onClick={() => setOrden(clave)}
              className={`flex-1 rounded px-1.5 py-0.5 ${
                orden === clave
                  ? "bg-stone-800 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {texto}
            </button>
          ))}
        </div>
        <p className="text-[10px] text-stone-500">
          {lista.length} organizaciones · {fmtNumero(totalVotos)} votos válidos
        </p>
      </div>

      <ul className="min-h-0 flex-1 divide-y divide-stone-100 overflow-auto">
        {lista.map((o) => {
          const activa = abierta === o.organizacion;
          return (
            <li key={o.organizacion} className="bg-white">
              <button
                onClick={() => setAbierta(activa ? null : o.organizacion)}
                className="w-full px-3 py-2 text-left hover:bg-amber-50/60"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{ background: colorOrganizacion(o.organizacion) }}
                    />
                    <span className="truncate text-xs font-medium text-stone-800">
                      {o.organizacion}
                    </span>
                  </span>
                  <span className="shrink-0 rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-semibold tabular-nums text-stone-700">
                    {o.victorias} {o.victorias === 1 ? "victoria" : "victorias"}
                  </span>
                </div>
                <div className="mt-1 flex items-center gap-2">
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-100">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${(o.votos / maximo) * 100}%`,
                        background: colorOrganizacion(o.organizacion),
                      }}
                    />
                  </div>
                  <span className="w-16 shrink-0 text-right text-[10px] tabular-nums text-stone-500">
                    {fmtNumero(o.votos)}
                  </span>
                  <span className="w-12 shrink-0 text-right text-[10px] tabular-nums text-stone-500">
                    {fmtPorcentaje(o.porcentaje)}
                  </span>
                </div>
              </button>

              {activa && (
                <div className="border-t border-stone-100 bg-stone-50/70 px-3 py-2">
                  <p className="mb-1 text-[10px] uppercase tracking-wide text-stone-500">
                    Territorios ganados
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {o.territorios_ganados.map((t) => (
                      <button
                        key={t.id}
                        onClick={() => onElegir(t.id)}
                        className="rounded-full border border-stone-300 bg-white px-2 py-0.5 text-[10px] text-stone-700 hover:border-stone-500"
                      >
                        {t.nombre}
                      </button>
                    ))}
                  </div>
                  <p className="mt-2 text-[10px] text-stone-500">
                    {o.victorias} de {o.territorios} territorios ·{" "}
                    {o.segundos} segundos lugares
                  </p>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
