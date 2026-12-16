"use client";

import { useMemo, useState } from "react";
import type { Dignidad, Territorio } from "@/lib/tipos";
import { colorOrganizacion } from "@/lib/colores";
import { fmtNumero, fmtPorcentaje, normalizar } from "@/lib/formato";

type Props = {
  territorios: Territorio[];
  dignidad: Dignidad;
  onElegir: (id: string) => void;
};

type Orden = "votos" | "margen" | "nombre";

export default function TablaTop({ territorios, dignidad, onElegir }: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<Orden>("votos");

  const filas = useMemo(() => {
    const q = normalizar(busqueda);
    const lista = territorios
      .filter((t) => {
        if (!q) return true;
        return (
          normalizar(t.TERRITORIO).includes(q) ||
          normalizar(t.PROVINCIA ?? "").includes(q) ||
          normalizar(t.ORGANIZACION_1 ?? "").includes(q) ||
          normalizar(t.CANDIDATO_1 ?? "").includes(q)
        );
      })
      .map((t) => ({
        t,
        margen:
          t.PORC_1 != null && t.PORC_2 != null ? t.PORC_1 - t.PORC_2 : -1,
      }));

    lista.sort((a, b) => {
      if (orden === "nombre") {
        return a.t.TERRITORIO.localeCompare(b.t.TERRITORIO, "es");
      }
      if (orden === "margen") return b.margen - a.margen;
      return (b.t.VOTOS_1 ?? 0) - (a.t.VOTOS_1 ?? 0);
    });
    return lista;
  }, [territorios, busqueda, orden]);

  function descargar() {
    const cabecera = [
      "Territorio",
      "Provincia",
      "Ganador",
      "Organizacion",
      "Votos",
      "Porcentaje",
      "Segundo",
      "Votos segundo",
      "Porcentaje segundo",
      "Margen pp",
      "Participacion",
    ];
    const lineas = filas.map(({ t, margen }) => [
      t.TERRITORIO,
      t.PROVINCIA ?? "",
      t.CANDIDATO_1 ?? "",
      t.ORGANIZACION_1 ?? "",
      t.VOTOS_1 ?? "",
      t.PORC_1 ?? "",
      t.CANDIDATO_2 ?? "",
      t.VOTOS_2 ?? "",
      t.PORC_2 ?? "",
      margen >= 0 ? margen.toFixed(2) : "",
      t.PARTICIPACION ?? "",
    ]);
    const escapar = (v: string | number) =>
      `"${String(v).replace(/"/g, '""')}"`;
    const texto = [cabecera, ...lineas]
      .map((f) => f.map(escapar).join(";"))
      .join("\r\n");
    const blob = new Blob(["\ufeff" + texto], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `top_${dignidad.toLowerCase()}_2026.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-stone-200 p-3">
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          placeholder="Buscar cantón, provincia, organización…"
          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none placeholder:text-stone-400 focus:border-stone-500"
        />
        <div className="flex items-center justify-between gap-2">
          <div className="flex rounded-md border border-stone-300 p-0.5 text-[11px]">
            {(
              [
                ["votos", "Más votos"],
                ["margen", "Mayor margen"],
                ["nombre", "A-Z"],
              ] as [Orden, string][]
            ).map(([clave, texto]) => (
              <button
                key={clave}
                onClick={() => setOrden(clave)}
                className={`rounded px-1.5 py-0.5 ${
                  orden === clave
                    ? "bg-stone-800 text-white"
                    : "text-stone-600 hover:bg-stone-100"
                }`}
              >
                {texto}
              </button>
            ))}
          </div>
          <button
            onClick={descargar}
            className="rounded-md border border-stone-300 px-2 py-1 text-[11px] font-medium text-stone-700 hover:bg-stone-100"
          >
            Descargar CSV
          </button>
        </div>
        <p className="text-[10px] text-stone-500">
          {filas.length} territorios · toca una fila para ver el detalle
        </p>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <table className="w-full text-xs">
          <thead className="sticky top-0 z-10 bg-stone-50 text-[10px] uppercase tracking-wide text-stone-500">
            <tr>
              <th className="px-3 py-2 text-left font-medium">Territorio</th>
              <th className="px-3 py-2 text-left font-medium">Ganador</th>
              <th className="px-3 py-2 text-right font-medium">Votos</th>
              <th className="px-3 py-2 text-right font-medium">%</th>
              <th className="px-3 py-2 text-right font-medium">Margen</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {filas.map(({ t, margen }) => (
              <tr
                key={t.ID}
                onClick={() => onElegir(t.ID)}
                className="cursor-pointer bg-white hover:bg-amber-50/60"
              >
                <td className="px-3 py-2">
                  <p className="font-medium text-stone-800">{t.TERRITORIO}</p>
                  {t.PROVINCIA && t.PROVINCIA !== t.TERRITORIO ? (
                    <p className="text-[10px] text-stone-500">{t.PROVINCIA}</p>
                  ) : null}
                </td>
                <td className="px-3 py-2">
                  <p className="flex items-center gap-1.5 text-stone-700">
                    <span
                      className="inline-block h-2 w-2 shrink-0 rounded-full"
                      style={{
                        background: colorOrganizacion(t.ORGANIZACION_1 ?? ""),
                      }}
                    />
                    <span className="line-clamp-2">{t.CANDIDATO_1}</span>
                  </p>
                  <p className="truncate pl-3.5 text-[10px] text-stone-500">
                    {t.ORGANIZACION_1}
                  </p>
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-stone-700">
                  {fmtNumero(t.VOTOS_1)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-stone-700">
                  {fmtPorcentaje(t.PORC_1)}
                </td>
                <td className="px-3 py-2 text-right tabular-nums text-stone-500">
                  {margen >= 0 ? `+${margen.toFixed(1)}` : "—"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
