"use client";

import { useMemo, useState } from "react";
import type { Dignidad, Organizacion, Resultado } from "@/lib/tipos";
import { colorOrganizacion, nombreCorto } from "@/lib/colores";
import { descargarCsv, fmtNumero, fmtPorcentaje, normalizar } from "@/lib/formato";

type Props = {
  organizaciones: Organizacion[];
  resultados: Resultado[];
  dignidad: Dignidad;
  totalVotos: number;
  resaltada: string | null;
  onResaltar: (organizacion: string | null) => void;
  onElegir: (id: string) => void;
};

type Orden = "victorias" | "votos";

const MEJORES = 5;
const CONTROL =
  "rounded-md border border-stone-300 bg-white px-2 py-1 text-[11px] text-stone-700";

export default function RankingOrganizaciones({
  organizaciones,
  resultados,
  dignidad,
  totalVotos,
  resaltada,
  onResaltar,
  onElegir,
}: Props) {
  const [busqueda, setBusqueda] = useState("");
  const [orden, setOrden] = useState<Orden>("victorias");
  const [limite, setLimite] = useState(10);

  const lista = useMemo(() => {
    const q = normalizar(busqueda);
    return organizaciones
      .filter(
        (o) =>
          !q ||
          normalizar(o.organizacion).includes(q) ||
          normalizar(nombreCorto(o.organizacion)).includes(q)
      )
      .sort((a, b) =>
        orden === "votos"
          ? b.votos - a.votos
          : b.victorias - a.victorias || b.votos - a.votos
      );
  }, [organizaciones, busqueda, orden]);

  const visibles = limite ? lista.slice(0, limite) : lista;
  const valor = (o: Organizacion) => (orden === "votos" ? o.votos : o.victorias);
  const maximo = Math.max(1, ...organizaciones.map(valor));
  const cargos = dignidad === "ALCALDE" ? "alcaldías" : "prefecturas";
  const contar = (n: number) => `${n} ${n === 1 ? cargos.slice(0, -1) : cargos}`;

  function descargar() {
    descargarCsv(
      `top_organizaciones_${dignidad === "ALCALDE" ? "alcaldes" : "prefectos"}_2026.csv`,
      [
        [
          "Puesto", "Organizacion", "Victorias", "Segundos lugares",
          "Territorios donde compitio", "Votos", "Porcentaje del total",
          "Territorios ganados",
        ],
        ...visibles.map((o, i) => [
          i + 1, o.organizacion, o.victorias, o.segundos, o.territorios, o.votos,
          o.porcentaje, o.territorios_ganados.map((t) => t.nombre).join(", "),
        ]),
      ]
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-2 border-b border-stone-200 p-3">
        <input
          value={busqueda}
          onChange={(e) => setBusqueda(e.target.value)}
          aria-label="Buscar organización"
          placeholder="Buscar organización…"
          className="w-full rounded-md border border-stone-300 bg-white px-2.5 py-1.5 text-xs outline-none placeholder:text-stone-500 focus:border-stone-500"
        />
        <div className="grid grid-cols-2 gap-2">
          <select
            aria-label="Ordenar por"
            value={orden}
            onChange={(e) => setOrden(e.target.value as Orden)}
            className={CONTROL}
          >
            <option value="victorias">Más {cargos}</option>
            <option value="votos">Más votos</option>
          </select>
          <select
            aria-label="Cantidad de organizaciones"
            value={limite}
            onChange={(e) => setLimite(Number(e.target.value))}
            className={CONTROL}
          >
            <option value={10}>Top 10</option>
            <option value={25}>Top 25</option>
            <option value={50}>Top 50</option>
            <option value={0}>Todas</option>
          </select>
        </div>
        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-600">
          <span>
            {visibles.length} de {lista.length} · {fmtNumero(totalVotos)} votos válidos
          </span>
          <button
            onClick={descargar}
            className="rounded-md border border-stone-300 px-2 py-1 font-medium text-stone-700 hover:bg-stone-100"
          >
            Descargar CSV
          </button>
        </div>
      </div>

      <ol className="min-h-0 flex-1 divide-y divide-stone-100 overflow-auto">
        {visibles.map((o, i) => {
          const activa = resaltada === o.organizacion;
          return (
            <li key={o.organizacion}>
              <button
                onClick={() => onResaltar(activa ? null : o.organizacion)}
                aria-expanded={activa}
                title="Resaltar en el mapa"
                className={`grid w-full grid-cols-[1.25rem_1fr_auto] gap-x-2 px-3 py-2 text-left hover:bg-amber-50 ${
                  activa ? "bg-amber-50" : ""
                }`}
              >
                <span className="text-xs tabular-nums text-stone-500">{i + 1}</span>
                <span className="text-xs font-medium text-stone-800">
                  {nombreCorto(o.organizacion)}
                </span>
                <span className="text-right text-xs font-semibold tabular-nums text-stone-800">
                  {orden === "votos" ? fmtNumero(o.votos) : contar(o.victorias)}
                </span>
                <span className="col-start-2 mt-1.5 h-1.5">
                  <span
                    className="block h-full rounded-r"
                    style={{
                      width: `${(valor(o) / maximo) * 100}%`,
                      background: colorOrganizacion(o.organizacion),
                    }}
                  />
                </span>
                <span className="text-right text-[10px] tabular-nums text-stone-600">
                  {orden === "votos"
                    ? `${fmtPorcentaje(o.porcentaje)} · ${contar(o.victorias)}`
                    : `${fmtNumero(o.votos)} votos · ${fmtPorcentaje(o.porcentaje)}`}
                </span>
              </button>
              {activa && (
                <FichaOrganizacion
                  organizacion={o}
                  resultados={resultados}
                  onElegir={onElegir}
                />
              )}
            </li>
          );
        })}
        {visibles.length === 0 && (
          <li className="p-6 text-center text-xs text-stone-500">
            Ninguna organización coincide con la búsqueda.
          </li>
        )}
      </ol>
    </div>
  );
}

function FichaOrganizacion({
  organizacion: o,
  resultados,
  onElegir,
}: {
  organizacion: Organizacion;
  resultados: Resultado[];
  onElegir: (id: string) => void;
}) {
  const mejores = resultados
    .filter((r) => r.ORG === o.organizacion)
    .sort((a, b) => b.VOTOS - a.VOTOS)
    .slice(0, MEJORES);

  return (
    <div className="space-y-3 border-t border-stone-100 bg-stone-50 px-3 py-3 text-[11px]">
      <p className="text-stone-600">
        {o.organizacion} · compitió en {o.territorios}, con {o.victorias} primeros y{" "}
        {o.segundos} segundos lugares
      </p>

      <div>
        <p className="mb-1 font-semibold text-stone-700">Sus candidatos más votados</p>
        <table className="w-full">
          <tbody>
            {mejores.map((r) => (
              <tr
                key={`${r.ID}-${r.PUESTO}`}
                onClick={() => onElegir(r.ID)}
                className="cursor-pointer align-top hover:bg-amber-50"
              >
                <td className="py-1 pr-2">
                  <button className="text-left text-stone-800">{r.CANDIDATO}</button>
                  <p className="text-[10px] text-stone-500">
                    {r.TERRITORIO} · {r.PUESTO}.º lugar
                  </p>
                </td>
                <td className="whitespace-nowrap py-1 text-right tabular-nums text-stone-700">
                  {fmtNumero(r.VOTOS)}
                  <p className="text-[10px] text-stone-500">{fmtPorcentaje(r.PORCENTAJE)}</p>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {o.territorios_ganados.length > 0 && (
        <div>
          <p className="mb-1 font-semibold text-stone-700">Territorios ganados</p>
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
        </div>
      )}
    </div>
  );
}
