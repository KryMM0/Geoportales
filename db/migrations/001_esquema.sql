-- 001_esquema.sql
-- Esquema del geoportal electoral en PostgreSQL + PostGIS.
-- Se aplica sobre Supabase (o cualquier PostGIS) antes de cargar datos.
-- Es repetible: se puede ejecutar más de una vez sin romper nada.

create extension if not exists postgis with schema extensions;

-- ---------------------------------------------------------------- limites

create table if not exists provincias (
    id          text primary key,
    nombre      text not null,
    geom        extensions.geometry(MultiPolygon, 4326) not null
);

create table if not exists cantones (
    id           text primary key,
    nombre       text not null,
    provincia_id text not null references provincias(id),
    codcan       integer,
    geom         extensions.geometry(MultiPolygon, 4326) not null
);

create index if not exists cantones_geom_idx on cantones using gist (geom);
create index if not exists provincias_geom_idx on provincias using gist (geom);

-- ---------------------------------------------------------------- resultados

create table if not exists territorios (
    id              text not null,
    cod_dignidad    integer not null,
    dignidad        text not null,
    nivel           text not null,
    territorio      text not null,
    provincia       text,
    canton          text,
    candidato_1     text,
    organizacion_1  text,
    votos_1         integer,
    porc_1          numeric(6,2),
    candidato_2     text,
    organizacion_2  text,
    votos_2         integer,
    porc_2          numeric(6,2),
    n_opciones      integer,
    votos_validos   integer,
    nulos           integer,
    blancos         integer,
    sufragantes     integer,
    electores       integer,
    participacion   numeric(6,2),
    actas_validas   integer,
    actas_novedad   integer,
    actas_pendientes integer,
    corte_cne       text,
    primary key (id, cod_dignidad, nivel)
);

create table if not exists resultados (
    id             bigserial primary key,
    cod_dignidad   integer not null,
    dignidad       text not null,
    nivel          text not null,
    territorio_id  text not null,
    territorio     text not null,
    puesto         integer not null,
    candidato      text,
    organizacion   text,
    listas         bigint,
    votos          integer,
    porcentaje     numeric(6,2)
);

create index if not exists resultados_territorio_idx on resultados (territorio_id);
create index if not exists resultados_dignidad_idx on resultados (cod_dignidad, nivel);

-- ---------------------------------------------------------------- vistas

-- Ganador por canton (alcaldes)
create or replace view v_ganadores_alcalde as
select t.id, t.territorio, t.provincia, c.nombre as canton,
       t.candidato_1, t.organizacion_1, t.votos_1, t.porc_1,
       t.candidato_2, t.organizacion_2, t.votos_2, t.porc_2,
       t.votos_1 - coalesce(t.votos_2, 0) as margen,
       t.participacion, t.corte_cne
from territorios t
left join cantones c on c.id = t.id
where t.cod_dignidad = 18 and t.nivel = 'CANTON';

-- Ganador por provincia (prefectos)
create or replace view v_ganadores_prefecto as
select t.id, t.territorio, t.candidato_1, t.organizacion_1,
       t.votos_1, t.porc_1, t.candidato_2, t.organizacion_2,
       t.votos_2, t.porc_2, t.votos_1 - coalesce(t.votos_2, 0) as margen,
       t.participacion, t.corte_cne
from territorios t
where t.cod_dignidad = 17 and t.nivel = 'PROVINCIA';

-- Ranking de organizaciones (una fila por dignidad y organizacion)
create or replace view v_top_organizaciones as
select cod_dignidad, dignidad, organizacion,
       sum(votos) as votos,
       count(*) as candidaturas,
       count(*) filter (where puesto = 1) as victorias,
       count(*) filter (where puesto = 2) as segundos
from resultados
where (cod_dignidad = 18 and nivel = 'CANTON')
   or (cod_dignidad = 17 and nivel = 'PROVINCIA')
group by cod_dignidad, dignidad, organizacion;

-- ---------------------------------------------------------------- seguridad

-- El sitio solo lee. La escritura llega por QGIS y por los cargadores.
do $$
declare t text;
begin
    foreach t in array array['provincias', 'cantones', 'territorios', 'resultados']
    loop
        execute format('revoke all on %I from anon, authenticated', t);
        execute format('grant select on %I to anon, authenticated', t);
    end loop;
end $$;

revoke all on v_ganadores_alcalde, v_ganadores_prefecto, v_top_organizaciones
    from anon, authenticated;
grant select on v_ganadores_alcalde, v_ganadores_prefecto, v_top_organizaciones
    to anon, authenticated;
