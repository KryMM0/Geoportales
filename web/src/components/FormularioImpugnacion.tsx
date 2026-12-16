"use client";

import { type ReactNode, type SyntheticEvent, useMemo, useState } from "react";
import type { Dignidad, Resultado, Territorio } from "@/lib/tipos";
import { LIMITES, MOTIVOS, type NuevaImpugnacion } from "@/lib/impugnaciones";
import { nombreCorto } from "@/lib/colores";
import { fmtNumero } from "@/lib/formato";

type Props = {
  dignidad: Dignidad;
  territorios: Territorio[];
  resultados: Resultado[];
  territorioId: string;
  onTerritorio: (id: string) => void;
  onRegistrada: (id: number) => void;
};

const CAMPO =
  "w-full min-w-0 rounded-md border border-stone-300 bg-white px-2 py-1.5 text-xs text-stone-800 outline-none focus:border-stone-600 disabled:bg-stone-100 disabled:text-stone-500";

const VACIO = {
  motivo: "",
  acta: "",
  votos: "",
  descripcion: "",
  evidencia: "",
  nombre: "",
};

export default function FormularioImpugnacion({
  dignidad,
  territorios,
  resultados,
  territorioId,
  onTerritorio,
  onRegistrada,
}: Props) {
  const [campos, setCampos] = useState(VACIO);
  // el candidato solo vale para el territorio en que se eligió
  const [eleccion, setEleccion] = useState({ territorio: "", puesto: "" });
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const esAlcalde = dignidad === "ALCALDE";
  const ordenados = useMemo(
    () =>
      [...territorios].sort((a, b) =>
        a.TERRITORIO.localeCompare(b.TERRITORIO, "es")
      ),
    [territorios]
  );
  const candidatos = resultados.filter((r) => r.ID === territorioId);
  const puesto = eleccion.territorio === territorioId ? eleccion.puesto : "";
  const candidato = candidatos.find((c) => String(c.PUESTO) === puesto);

  const cambiar = (campo: keyof typeof VACIO, valor: string) =>
    setCampos((c) => ({ ...c, [campo]: valor }));

  async function enviar(e: SyntheticEvent) {
    e.preventDefault();
    if (enviando) return;
    setEnviando(true);
    setError(null);
    const cuerpo: NuevaImpugnacion = {
      dignidad,
      territorio_id: territorioId,
      puesto: candidato ? candidato.PUESTO : null,
      motivo: campos.motivo,
      acta: campos.acta,
      votos_reclamados: candidato && campos.votos !== "" ? Number(campos.votos) : null,
      descripcion: campos.descripcion,
      evidencia_url: campos.evidencia,
      presentado_por: campos.nombre,
    };
    try {
      const respuesta = await fetch("api/impugnaciones", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(cuerpo),
      });
      const datos = await respuesta.json();
      if (!respuesta.ok) throw new Error(datos.error);
      onRegistrada(datos.id);
    } catch (err) {
      setError((err instanceof Error && err.message) || "No se pudo registrar.");
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-3 p-3">
      <Campo etiqueta={esAlcalde ? "Cantón" : "Provincia"}>
        <select
          required
          value={territorioId}
          onChange={(e) => onTerritorio(e.target.value)}
          className={CAMPO}
        >
          <option value="">Elegir…</option>
          {ordenados.map((t) => (
            <option key={t.ID} value={t.ID}>
              {t.TERRITORIO}
              {esAlcalde && t.PROVINCIA ? ` (${t.PROVINCIA})` : ""}
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Qué se impugna">
        <select
          value={puesto}
          disabled={!territorioId}
          onChange={(e) =>
            setEleccion({ territorio: territorioId, puesto: e.target.value })
          }
          className={CAMPO}
        >
          <option value="">Todo el resultado del territorio</option>
          {candidatos.map((c) => (
            <option key={c.PUESTO} value={c.PUESTO}>
              {c.PUESTO}. {c.CANDIDATO} ({nombreCorto(c.ORG)})
            </option>
          ))}
        </select>
      </Campo>

      <Campo etiqueta="Motivo">
        <select
          required
          value={campos.motivo}
          onChange={(e) => cambiar("motivo", e.target.value)}
          className={CAMPO}
        >
          <option value="">Elegir…</option>
          {Object.entries(MOTIVOS).map(([clave, nombre]) => (
            <option key={clave} value={clave}>
              {nombre}
            </option>
          ))}
        </select>
      </Campo>

      {candidato && (
        <Campo
          etiqueta="Votos que deberían constar"
          opcional
          ayuda={`El CNE publica ${fmtNumero(candidato.VOTOS)} votos para esta candidatura en todo el territorio.`}
        >
          <input
            type="number"
            min={0}
            max={LIMITES.votosMax}
            step={1}
            value={campos.votos}
            onChange={(e) => cambiar("votos", e.target.value)}
            className={CAMPO}
          />
        </Campo>
      )}

      <Campo etiqueta="Número de acta" opcional>
        <input
          maxLength={LIMITES.actaMax}
          value={campos.acta}
          onChange={(e) => cambiar("acta", e.target.value)}
          className={CAMPO}
        />
      </Campo>

      <Campo
        etiqueta="Descripción"
        ayuda={`${campos.descripcion.trim().length} de ${LIMITES.descripcionMax}; mínimo ${LIMITES.descripcionMin}. Será visible: no incluyas datos personales.`}
      >
        <textarea
          required
          rows={4}
          minLength={LIMITES.descripcionMin}
          maxLength={LIMITES.descripcionMax}
          value={campos.descripcion}
          onChange={(e) => cambiar("descripcion", e.target.value)}
          className={CAMPO}
        />
      </Campo>

      <Campo etiqueta="Enlace a la evidencia" opcional ayuda="Debe empezar con https://">
        <input
          type="url"
          pattern="https://.+"
          maxLength={LIMITES.enlaceMax}
          placeholder="https://"
          value={campos.evidencia}
          onChange={(e) => cambiar("evidencia", e.target.value)}
          className={CAMPO}
        />
      </Campo>

      <Campo
        etiqueta="Presentada por"
        ayuda="Persona u organización. Se guarda, pero no se muestra en el geoportal."
      >
        <input
          required
          minLength={LIMITES.nombreMin}
          maxLength={LIMITES.nombreMax}
          value={campos.nombre}
          onChange={(e) => cambiar("nombre", e.target.value)}
          className={CAMPO}
        />
      </Campo>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-2 text-xs text-red-900"
        >
          {error}
        </p>
      )}

      <button
        disabled={enviando}
        className="w-full rounded-md bg-stone-800 px-3 py-2 text-xs font-medium text-white hover:bg-stone-700 disabled:opacity-60"
      >
        {enviando ? "Registrando…" : "Registrar impugnación"}
      </button>
    </form>
  );
}

function Campo({
  etiqueta,
  opcional,
  ayuda,
  children,
}: {
  etiqueta: string;
  opcional?: boolean;
  ayuda?: string;
  children: ReactNode;
}) {
  return (
    <label className="block space-y-1">
      <span className="block text-[11px] font-medium text-stone-700">
        {etiqueta}
        {opcional && <span className="font-normal text-stone-500"> (opcional)</span>}
      </span>
      {children}
      {ayuda && <span className="block text-[10px] text-stone-500">{ayuda}</span>}
    </label>
  );
}
