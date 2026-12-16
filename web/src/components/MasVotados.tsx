"use client";

import { useState } from "react";
import type { Datos, Dignidad, Territorio } from "@/lib/tipos";
import { colorOrganizacion, nombreCorto } from "@/lib/colores";
import {
  actasPendientes,
  fmtNumero,
  fmtPorcentaje,
  UMBRAL_PENDIENTES,
} from "@/lib/formato";

type Medida = "votos" | "porcentaje";

type Props = {
  territorios: Datos["territorios"];
  onElegir: (dignidad: Dignidad, id: string) => void;
};

const PUESTOS = 5;

export default function MasVotados({ territorios, onElegir }: Props) {
  const [medida, setMedida] = useState<Medida>("votos");

  return (
    <div className="h-full space-y-5 overflow-auto p-3">
      <div>
        <div className="flex rounded-md border border-stone-300 p-0.5 text-[11px]">
          {(
            [
              ["votos", "Total de votos"],
              ["porcentaje", "Porcentaje"],
            ] as [Medida, string][]
          ).map(([clave, texto]) => (
            <button
              key={clave}
              onClick={() => setMedida(clave)}
              aria-pressed={medida === clave}
              className={`flex-1 rounded px-2 py-1 ${
                medida === clave
                  ? "bg-stone-800 text-white"
                  : "text-stone-600 hover:bg-stone-100"
              }`}
            >
              {texto}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-[11px] text-stone-600">
          {medida === "votos"
            ? "Ganadores con más votos del país. Favorece a los territorios con más electores."
            : "Ganadores con mayor parte de los votos válidos de su territorio."}
        </p>
      </div>

      <Cargo
        titulo="Alcalde más votado"
        territorios={Object.values(territorios.CANTON)}
        medida={medida}
        onElegir={(id) => onElegir("ALCALDE", id)}
      />
      <Cargo
        titulo="Prefecto más votado"
        territorios={Object.values(territorios.PROVINCIA)}
        medida={medida}
        onElegir={(id) => onElegir("PREFECTO", id)}
      />
    </div>
  );
}

function Cargo({
  titulo,
  territorios,
  medida,
  onElegir,
}: {
  titulo: string;
  territorios: Territorio[];
  medida: Medida;
  onElegir: (id: string) => void;
}) {
  const valor = (t: Territorio) => (medida === "votos" ? t.VOTOS_1 : t.PORC_1) ?? 0;
  const [primero, ...siguientes] = [...territorios]
    .sort((a, b) => valor(b) - valor(a))
    .slice(0, PUESTOS);
  if (!primero) return null;

  return (
    <section>
      <h2 className="mb-1.5 text-xs font-semibold text-stone-700">{titulo}</h2>

      <button
        onClick={() => onElegir(primero.ID)}
        title="Ver en el mapa"
        className="block w-full rounded-lg border border-stone-300 bg-stone-50 p-3 text-left hover:bg-amber-50"
      >
        <span className="block text-base font-semibold leading-tight text-stone-900">
          {primero.CANDIDATO_1}
        </span>
        <span className="block text-xs text-stone-600">{lugar(primero)}</span>
        <span className="mt-2 flex items-baseline gap-2 tabular-nums">
          <span className="text-2xl font-semibold text-stone-900">
            {medida === "votos"
              ? fmtNumero(primero.VOTOS_1)
              : fmtPorcentaje(primero.PORC_1)}
          </span>
          <span className="text-xs text-stone-600">
            {medida === "votos"
              ? `votos · ${fmtPorcentaje(primero.PORC_1)}`
              : `de los votos · ${fmtNumero(primero.VOTOS_1)} votos`}
          </span>
        </span>
        <span className="mt-1 flex items-center gap-1.5 text-[11px] text-stone-600">
          <span
            className="inline-block h-2 w-2 shrink-0 rounded-full"
            style={{ background: colorOrganizacion(primero.ORGANIZACION_1 ?? "") }}
          />
          {nombreCorto(primero.ORGANIZACION_1 ?? "")}
        </span>
        <Aviso territorio={primero} />
      </button>

      <ol start={2} className="mt-1 divide-y divide-stone-100">
        {siguientes.map((t, i) => (
          <li key={t.ID}>
            <button
              onClick={() => onElegir(t.ID)}
              title="Ver en el mapa"
              className="grid w-full grid-cols-[1.25rem_1fr_auto] gap-x-2 px-1 py-1.5 text-left hover:bg-amber-50"
            >
              <span className="text-xs tabular-nums text-stone-500">{i + 2}</span>
              <span className="min-w-0">
                <span className="block text-xs font-medium text-stone-800">
                  {t.CANDIDATO_1}
                </span>
                <span className="block text-[10px] text-stone-500">
                  {lugar(t)} · {nombreCorto(t.ORGANIZACION_1 ?? "")}
                </span>
                <span className="mt-1 block h-1.5">
                  <span
                    className="block h-full rounded-r"
                    style={{
                      width: `${(valor(t) / valor(primero)) * 100}%`,
                      background: colorOrganizacion(t.ORGANIZACION_1 ?? ""),
                    }}
                  />
                </span>
                <Aviso territorio={t} />
              </span>
              <span className="text-right tabular-nums">
                <span className="block text-xs font-semibold text-stone-800">
                  {medida === "votos" ? fmtNumero(t.VOTOS_1) : fmtPorcentaje(t.PORC_1)}
                </span>
                <span className="block text-[10px] text-stone-600">
                  {medida === "votos" ? fmtPorcentaje(t.PORC_1) : fmtNumero(t.VOTOS_1)}
                </span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Aviso({ territorio }: { territorio: Territorio }) {
  const pendientes = actasPendientes(territorio);
  if (pendientes < UMBRAL_PENDIENTES) return null;
  return (
    <span className="mt-1 block text-[10px] font-medium text-amber-800">
      ⚠ {fmtPorcentaje(pendientes)} de actas pendientes
    </span>
  );
}

function lugar(t: Territorio): string {
  return t.PROVINCIA && t.PROVINCIA !== t.TERRITORIO
    ? `${t.TERRITORIO}, ${t.PROVINCIA}`
    : t.TERRITORIO;
}
