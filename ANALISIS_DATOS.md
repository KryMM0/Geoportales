# Análisis del paquete `elecciones_2026` (CNE, 29-nov-2026)

Fecha del análisis: 16-dic-2026 · Archivos: `elecciones_2026.gpkg` (9,73 MB), `resultados.csv` (3,1 MB), `LEEME.txt`

Resumen: el paquete está **bien construido y es internamente consistente** (CSV = tabla, porcentajes cuadran, sin geometrías inválidas, jerarquía provincial/cantonal/parroquial casi exacta). Se detectaron **6 problemas concretos**, todos localizados y corregibles, más 3 limitaciones estructurales que conviene documentar antes de publicar mapas.

---

## 1. Inventario y estructura

| Elemento | Tipo | Filas / features | Llave |
|---|---|---|---|
| `provincias` | polígonos | 24 | `ID` = `PRO-<CODPRO>` |
| `cantones` | polígonos | 221 | `ID` = `CAN-<CODCAN>` |
| `parroquias` | polígonos | 1.235 | `ID` = `PAR-<CODPAR>` |
| `resultados` | tabla | 27.690 | `ID` + `COD_DIGNIDAD` + `PUESTO` |
| `territorios` | tabla | 2.609 | `ID` + `COD_DIGNIDAD` |

CRS: EPSG:4326 (WGS 84), `MULTIPOLYGON`, cabecera GeoPackage 1.4 correcta, `application_id` = `0x47504B47`, `integrity_check` = ok, índices R-Tree presentes en las tres capas.

---

## 2. CSV frente a GeoPackage

- 27.690 filas en ambos, 11 columnas idénticas.
- Comparación fila a fila: **0 filas exclusivas del CSV, 0 de la base, mismo orden**.
- `resultados.csv` es, literalmente, un volcado de la tabla `resultados`. ✔

## 3. Consistencia interna de los datos electorales

Verificado sin excepciones:

- 0 nulos, 0 votos negativos, 0 porcentajes fuera de [0, 100].
- `PUESTO` es único por territorio/dignidad y el puesto 1 siempre es el más votado.
- Σ votos por territorio = `VOTOS_VALIDOS` en los 2.609 territorios (diferencia máxima ≤ 1 voto por redondeo).
- `PORCENTAJE` = `VOTOS / VOTOS_VALIDOS` en las 27.690 filas (desvío > 0,05 pp: **0 casos**).
- Suma de porcentajes = 100 en 2.599 de 2.609 grupos; los 10 restantes son territorios con 0 votos (Cuba, Venezuela y 9 parroquias sin actas).
- Σ `NULOS`, `BLANCOS`, `SUFRAGANTES` de cantones ≈ fila `NACIONAL` (desvío < 50 votos).

## 4. Calidad geométrica y topológica

| Control | Resultado |
|---|---|
| Geometrías nulas o vacías | 0 |
| Geometrías inválidas (auto-intersección, etc.) | **0** (1.480 polígonos) |
| ID duplicados o nulos | 0 |
| Tipo declarado vs real | `MULTIPOLYGON` en el 100 % |
| Vértices | 21.242 / 53.460 / 214.043 |
| Holes (anillos interiores) | 2 / 4 / 8 — lagos y enclaves menores |
| Área total (geodésica WGS84) | **256.514 km²** (oficial ≈ 256.370; +0,06 %) |

**La jerarquía es prácticamente una partición exacta:**

| Comparación | Suma de áreas | Diferencia |
|---|---|---|
| provincias | 256.514,1 km² | — |
| cantones | 256.515,3 km² | +1,2 km² (+0,0005 %) |
| parroquias | 256.508,8 km² | −6,5 km² (−0,0025 %) |

Unión real: cantones ⊂ provincias deja 10,7 km² fuera (diferencias de digitalización de límites costeros). No hay solapes relevantes entre cantones (0,6 km² en total).

## 5. Problemas detectados

### 5.1 Dos parroquias con `CODCAN` equivocado (error real de referencia)
`PAR-240 MEMBRILLO` y `PAR-3110 QUIROGA` pertenecen al cantón **Bolívar (Manabí)**, pero traen `CODCAN = 25`, que es el código del **Bolívar de Carchi**.

Efecto: al agregar por cantón, el Bolívar de Carchi aparece con 8 parroquias y 578 km² (su polígono real tiene 358,7 km²), y 218 km² quedan "dentro" del Bolívar de Manabí. Es la única colisión de códigos del paquete (2 casos de 1.235). Solución: `CODCAN = 485`.

### 5.2 Límite Santa Isabel / Camilo Ponce Enríquez incoherente entre niveles
En Azuay, las parroquias de **Camilo Ponce Enríquez** suman 412,4 km² frente a los 214,4 km² del polígono cantonal; **197 km² caen dentro del cantón Santa Isabel**, cuyas parroquias suman 628,9 km² frente a 827,3 km² del polígono cantonal. Los dos niveles cartográficos no coinciden en ese límite (cantón creado en 2002, delimitación posterior). Afecta a 2 de 221 cantones.

### 5.3 Seis parroquias con resultados y sin polígono
`PAR-4740 NUEVA TRONCAL`, `PAR-4750 SOSOTE`, `PAR-4755 LA PRIMAVERA`, `PAR-4760 LA MAGDALENA`, `PAR-4765 JUAN MONTALVO`, `PAR-4766 SHUAR PASTAZA` (≈ 13.800 votos). Son parroquias creadas después de la cartografía base. Se pueden ubicar por su cantón padre:

| Parroquia | Cantón | Electores |
|---|---|---|
| SOSOTE | Rocafuerte (Manabí) | 3.944 |
| JUAN MONTALVO | Cayambe (Pichincha) | 6.996 |
| LA PRIMAVERA | Shushufindi (Sucumbíos) | 1.227 |
| LA MAGDALENA | Shushufindi (Sucumbíos) | 1.550 |
| NUEVA TRONCAL | Cascales (Sucumbíos) | 2.377 |
| SHUAR PASTAZA | Pastaza (Pastaza) | 2.058 |

### 5.4 Código duplicado «NUEVA TRONCAL»
En la capa existe `PAR-9997 NUEVA TRONCAL` (Cascales) y en resultados llega como `PAR-4740` con el mismo nombre. Hay que decidir cuál es el código válido: con el actual, esa parroquia sale **sin polígono** aunque sí lo tiene.

### 5.5 El cantón Sevilla Don Bosco no tiene polígono
`CAN-927` (Morona Santiago, 12.332 electores, 8.280 votos válidos) no está en la capa de cantones, pero **sí existe la parroquia `PAR-3830 SEVILLA DON BOSCO` (2.241 km²)**. Basta disolver esa parroquia para obtener el polígono cantonal. Es el único cantón del país sin geometría.

### 5.6 Tres parroquias rurales sin resultados
`PAR-370 BORBÓN` (Eloy Alfaro), `PAR-3830 SEVILLA DON BOSCO` (Morona) y `PAR-9997 NUEVA TRONCAL` (Cascales). Las dos últimas se explican por 5.4 y 5.5. Borbón no tiene fila de junta parroquial en el corte del CNE.

## 6. Cobertura espacial: qué se puede pintar

| Dignidad | Nivel | Territorios | Con polígono |
|---|---|---|---|
| Prefecto | Provincia | 23 | 23 (100 %) |
| Prefecto | Cantón | 219 | 218 (99,5 %) |
| Alcalde | Cantón | 222 | 221 (99,5 %) |
| Concejales urbanos | Cantón | 205 | 204 (99,5 %) |
| Concejales rurales | Cantón | 182 | 182 (100 %) |
| Concejales por circunscripción | Cantón / Circ. | 17 / 38 | 17 / **0** |
| Juntas parroquiales | Parroquia | 824 | 818 (99,3 %) |
| CPCCS (3 dignidades) | Cantón | 260 | 221 (85 %) |
| CPCCS (3 dignidades) | Provincia | 27 | 24 (89 %) |
| CPCCS (3 dignidades) | Nacional | 1 | 0 |

Territorios sin geometría, por diseño: total nacional (1), circunscripciones (53), provincias del exterior `PRO-26/27/28`, y 38 países (`CAN-…`) del voto en el exterior.

**Hallazgo importante sobre las 417 parroquias "sin resultados":** no es un error. La capa tiene 1.235 parroquias (821 rurales + 414 urbanas) y el CNE solo publica juntas parroquiales en parroquias **rurales**: 818 de 821 rurales tienen resultados (99,6 %) y las 414 urbanas no tienen elección de junta. Cobertura efectiva = 100 % de lo que corresponde.

**Galápagos:** no tiene fila de prefecto en ningún nivel (ni provincia ni cantón) — coherente con su régimen especial. Sus 3 cantones sí tienen alcalde, concejales y CPCCS. Los totales de "23 provincias" del LEEME, por tanto, son correctos.

## 7. Análisis espacial

### 7.1 Estructura y densidad
- Contigüidad tipo reina entre cantones: 5,37 vecinos de media (máx. 12). Solo 3 cantones aislados: San Cristóbal, Santa Cruz e Isabela (Galápagos, islas).
- Área municipal: de 18,7 km² a 19.856 km² (Pastaza).
- Densidad electoral (electores/km²): La Libertad 3.482, Salinas 939, Manta 750 … frente a Aguarico 0,45, Isabela 0,46, Arajuno 0,78. **Rango de 7.700:1**, lo que hace obligatorio usar escala logarítmica o cartograma en cualquier mapa de densidad.
- Correlación área ↔ electores: r = 0,19 (r = 0,28 en log-log). El tamaño del cantón explica muy poco del padrón: el país es profundamente heterogéneo.
- Correlación área ↔ participación: **r = −0,34**: los cantones grandes y amazónicos participan menos.

### 7.2 Autocorrelación espacial (Moran's I, contigüidad reina, 999 permutaciones)

| Variable (nivel cantonal) | Moran's I | p | Lectura |
|---|---|---|---|
| Participación % | **0,202** | < 0,001 | clustering claro |
| Voto ADN % | **0,180** | < 0,001 | clustering claro |
| N.º de opciones | **0,129** | < 0,001 | clustering |
| % actas pendientes | **0,140** | 0,007 | el atraso del escrutinio también es geográfico |
| Margen 1.º–2.º | −0,004 | 0,914 | aleatorio |

La participación **no se distribuye al azar**: hay regiones con comportamiento homogéneo. El margen de victoria, en cambio, es aleatorio en el espacio (la competitividad no se agrupa territorialmente).

### 7.3 Clusters (LISA) de participación

- **Alto-alto (96 cantones):** Santa Elena (91,3 %), Baba (89,8 %), Paquisha, Quijos, Puerto López, Pueblo Viejo. Costa centro-sur y estribaciones.
- **Bajo-bajo (59 cantones):** Eloy Alfaro (16,4 %), Aguarico (39,1 %), Taisha (51,8 %), Logroño, Deleg, Tiwintza. Núcleo amazónico y norte de Esmeraldas.
- **Atípicos bajos (baja rodeada de alta):** Balzar, Palora, Zaruma, Guayaquil (74,9 %), Oña.

El **16,45 % de Eloy Alfaro** es un outlier extremo (z = −8,4) y coincide con el mayor atraso de escrutinio del país: **112 de 139 actas pendientes (80,6 %)**. No es un dato electoral real, es un dato incompleto. Lo mismo ocurre con Taisha (57,7 % de actas pendientes) y Aguarico (66,7 %).

## 8. Análisis electoral

### 8.1 Participación
- Alcalde, agregado nacional: 10.660.320 sufragantes sobre 13.338.752 electores = **79,9 %**. Votos válidos = 85,45 % de los sufragantes.
- Media cantonal 81,2 %, mediana ~81 %, rango 16,5 %–91,3 %.
- 9 cantones por debajo del 70 %, todos con actas pendientes o del exterior.

### 8.2 Fuerzas políticas
- **ADN** ganó **7 de 23 prefecturas** y **24 de 222 alcaldías (10,8 %)**, además de 1.974.453 votos en alcaldías (21,7 % del total municipal) — primera fuerza por votos.
- Le siguen PSC (10 alcaldías), Avanza (10), Centro Democrático (10), Pachakutik (13), Unidad Popular (6), Sociedad Patriótica (6), PSE (6).
- **113 organizaciones distintas** ganaron al menos un cantón: el mapa municipal es un mosaico de movimientos locales, no un sistema de dos bloques.

### 8.3 Competitividad
- Margen mediano 1.º–2.º: alcalde 9,1 pp; prefecto 12,3 pp; juntas parroquiales 10,6 pp.
- **31,1 % de las alcaldías se definieron por menos de 5 pp** y 8,6 % por menos de 1 pp. Las más reñidas: Chillanes (31,93 % vs 31,92 %, **2 votos**), Durán (141 votos), Pimampiro (15), Sucúa (20), Guayaquil (4.116).
- Las circunscripciones de concejales son las más fragmentadas (mediana 2,2 pp; 17,6 % bajo 1 pp).

### 8.4 CPCCS
- 26 candidaturas de mujeres, 38 de hombres y **una sola** de pueblos y nacionalidades en todo el país (288 territorios, 4,83 M de votos). Ese "100 %" por territorio es correcto pero **conviene revisarlo**: el CNE asigna 4 escaños a ese segmento.
- Conteo: cada elector marca **un** candidato (Σ votos por candidato = `VOTOS_VALIDOS`), así que los 7 primeros por votos nacionales serían: Abigail Padilla (720.480), Michelle Garzón (696.585), Isabela Barreiro (687.323), Ana Bastidas (681.734), Elena Berrazueta (666.893), Johanna Verdezoto (658.394) y Diana Jiménez (618.219) — con Rosa Carolina Acosta a 2.103 votos del séptimo puesto.
- **Inconsistencia detectada:** en 192 de 520 filas cantonales de CPCCS, `VOTOS_VALIDOS > SUFRAGANTES` (hasta 2,67×), y `VÁLIDOS + NULOS + BLANCOS` supera a los sufragantes entre 1,5 y 1,6 veces (Cuenca mujeres: 588.836 vs 360.979). Las tres columnas de CPCCS no son mutuamente reconciliables; los votos por candidato sí (suman exactamente `VOTOS_VALIDOS`). Si se va a mapear "nulos" o "participación" de CPCCS, hay que tratarlo con cuidado.

### 8.5 Escrutinio
- Actas válidas: 90,9 %–95,5 % según dignidad; CPCCS - Pueblos es la más atrasada (9.690 actas con novedad).
- 60 parroquias y 8 cantones superan el 20 % de actas pendientes, concentrados en Esmeraldas norte, Morona Santiago y Orellana.

---

## 9. Recomendaciones (por orden de impacto)

1. **Corregir `CODCAN` de PAR-240 y PAR-3110 a 485.** Es un error de 1 línea que distorsiona cualquier agregación por cantón en Carchi/Manabí.
2. **Resolver el duplicado NUEVA TRONCAL** (`PAR-9997` vs `PAR-4740`) y **generar el polígono de Sevilla Don Bosco** disolviendo `PAR-3830`. Con eso, alcalde pasa a 222/222 y juntas a 819/824.
3. **Documentar en el LEEME** que las 414 parroquias urbanas no tienen junta parroquial (evita el falso "417 sin resultados") y que Galápagos no elige prefecto.
4. **Revisar el límite Santa Isabel / Camilo Ponce Enríquez** en la fuente cartográfica; es el único desajuste de área relevante (197 km²).
5. **Añadir índices** en `resultados(ID, COD_DIGNIDAD)` y `territorios(ID, COD_DIGNIDAD)`; hoy las consultas del LEEME hacen *full scan* (aceptable con 27.690 filas, pero innecesario).
6. **Al mapear**: usar escala logarítmica o cartograma para densidad, excluir/marcar los territorios con actas pendientes > 20 % (Eloy Alfaro, Taisha, Aguarico) y no combinar nulos/blancos de CPCCS con sufragantes.
