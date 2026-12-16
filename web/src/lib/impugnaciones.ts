import type { Dignidad } from "./tipos";

/** Contrato entre el formulario, la ruta /api/impugnaciones y la tabla. */

export const MOTIVOS = {
  CONTEO: "Error en el conteo o la suma de votos",
  ACTA: "Inconsistencia en el acta",
  ASIGNACION: "Votos asignados a otra candidatura",
  ACTA_PENDIENTE: "Acta no contabilizada",
  OTRO: "Otro motivo",
} as const;

export const ESTADOS = {
  PENDIENTE: "Sin revisar",
  EN_REVISION: "En revisión",
  ACEPTADA: "Aceptada",
  RECHAZADA: "Rechazada",
} as const;

export type Motivo = keyof typeof MOTIVOS;
export type Estado = keyof typeof ESTADOS;

/** Lo que se muestra. No incluye quién la presentó: es un dato personal. */
export type Impugnacion = {
  id: number;
  dignidad: Dignidad;
  territorio_id: string;
  territorio: string;
  provincia: string | null;
  candidato: string | null;
  organizacion: string | null;
  motivo: Motivo;
  acta: string | null;
  votos_publicados: number | null;
  votos_reclamados: number | null;
  descripcion: string;
  evidencia_url: string | null;
  estado: Estado;
  resolucion: string | null;
  creado_en: string;
};

/** Lo que envía el formulario. Nombres y votos del CNE los pone el servidor. */
export type NuevaImpugnacion = {
  dignidad: Dignidad;
  territorio_id: string;
  /** Puesto del candidato en el territorio; null = todo el resultado. */
  puesto: number | null;
  motivo: string;
  acta: string;
  votos_reclamados: number | null;
  descripcion: string;
  evidencia_url: string;
  presentado_por: string;
};

export const LIMITES = {
  descripcionMin: 20,
  descripcionMax: 1000,
  nombreMin: 3,
  nombreMax: 120,
  actaMax: 40,
  enlaceMax: 500,
  votosMax: 20_000_000,
};
