import type { FeatureCollection } from "geojson";

export type Dignidad = "ALCALDE" | "PREFECTO";
export type Nivel = "PROVINCIA" | "CANTON";

export type Territorio = {
  ID: string;
  TERRITORIO: string;
  PROVINCIA: string | null;
  CANTON: string | null;
  CANDIDATO_1: string | null;
  ORGANIZACION_1: string | null;
  VOTOS_1: number | null;
  PORC_1: number | null;
  CANDIDATO_2: string | null;
  ORGANIZACION_2: string | null;
  VOTOS_2: number | null;
  PORC_2: number | null;
  N_OPCIONES: number | null;
  VOTOS_VALIDOS: number | null;
  NULOS: number | null;
  BLANCOS: number | null;
  SUFRAGANTES: number | null;
  ELECTORES: number | null;
  PARTICIPACION: number | null;
  ACTAS_VALIDAS: number | null;
  ACTAS_NOVEDAD: number | null;
  ACTAS_PENDIENTES: number | null;
  CORTE_CNE: string | null;
};

export type Resultado = {
  ID: string;
  NIVEL: Nivel;
  TERRITORIO: string;
  PUESTO: number;
  CANDIDATO: string;
  ORG: string;
  LISTAS: number;
  VOTOS: number;
  PORCENTAJE: number;
};

export type Organizacion = {
  organizacion: string;
  votos: number;
  candidatos: number;
  victorias: number;
  segundos: number;
  territorios: number;
  territorios_ganados: { id: string; nombre: string }[];
  porcentaje: number;
};

export type AgregadoOrganizaciones = {
  nivel: Nivel;
  votos_totales: number;
  organizaciones: Organizacion[];
};

export type Meta = {
  titulo: string;
  subtitulo: string;
  fuente: string;
  generado: string;
  corte_cne: string[];
  capas: { provincias: number; cantones: number };
  registros: { resultados_alcalde: number; resultados_prefecto: number };
  totales: {
    votos_validos: number;
    territorios_alcalde: number;
    territorios_prefecto: number;
  };
};

export type Datos = {
  meta: Meta;
  territorios: Record<Nivel, Record<string, Territorio>>;
  resultados: Record<Dignidad, Resultado[]>;
  organizaciones: Record<Dignidad, AgregadoOrganizaciones>;
  provincias: FeatureCollection;
  cantones: FeatureCollection;
};
