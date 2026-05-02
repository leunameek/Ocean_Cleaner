# Documento de Diseño: Agente Inteligente en el Mundo de Wumpus

## Índice

1. [Descripción del entorno](#1-descripción-del-entorno)
2. [Percepción del agente](#2-percepción-del-agente)
3. [Acciones disponibles](#3-acciones-disponibles)
4. [Sistema de puntuación](#4-sistema-de-puntuación)
5. [Base de conocimiento](#5-base-de-conocimiento)
6. [Motor de inferencia](#6-motor-de-inferencia)
7. [Algoritmo de búsqueda (BFS)](#7-algoritmo-de-búsqueda-bfs)
8. [Toma de decisiones del agente](#8-toma-de-decisiones-del-agente)
9. [Ciclo completo de ejecución](#9-ciclo-completo-de-ejecución)
10. [Generación del mundo](#10-generación-del-mundo)
11. [Limitaciones conocidas](#11-limitaciones-conocidas)

---

## 1. Descripción del entorno

El Mundo de Wumpus es un entorno clásico de inteligencia artificial descrito originalmente por Gregory Yob en 1973 y formalizado como problema de agente racional por Russell y Norvig en *Artificial Intelligence: A Modern Approach*.

El entorno consiste en una cuadrícula de **N × N** celdas (donde N puede ser 4, 6, 8, 10, 12 o 16). El agente se desplaza por esta cuadrícula con información incompleta: solo puede observar la celda en la que se encuentra en cada momento.

### Elementos del mundo

| Elemento | Descripción |
|---|---|
| **Agente** | Inicia en la esquina inferior izquierda `(N-1, 0)` mirando al Este. |
| **Wumpus** | Criatura que habita una celda de la cuadrícula. Si el agente entra en su celda, muere. Hay exactamente un Wumpus por partida. |
| **Fosos** | Celdas con un vacío. Si el agente cae en uno, muere. Se distribuyen aleatoriamente (~18% de las celdas). |
| **Oro** | Un único lingote ubicado en alguna celda del mapa. El objetivo del agente es encontrarlo y escapar. |
| **Hedor** | Percepción presente en las celdas adyacentes al Wumpus (norte, sur, este, oeste). |
| **Brisa** | Percepción presente en las celdas adyacentes a cualquier foso. |

### Sistema de coordenadas

La cuadrícula usa índices `(fila, columna)` comenzando en `(0, 0)` en la esquina superior izquierda. La celda inicial del agente es siempre `(N-1, 0)` — esquina **inferior** izquierda. Las cuatro direcciones cardinales se definen como:

- **Norte (N)**: fila − 1
- **Sur (S)**: fila + 1
- **Este (E)**: columna + 1
- **Oeste (W)**: columna − 1

---

## 2. Percepción del agente

En cada paso, el agente recibe una tupla de cinco señales booleanas que describen lo que percibe en su celda actual:

```
Percept = { stench, breeze, glitter, bump, scream }
```

| Campo | Cuándo es `true` |
|---|---|
| `stench` | El agente está en una celda adyacente al Wumpus **y** el Wumpus sigue vivo. |
| `breeze` | El agente está en una celda adyacente a al menos un foso. |
| `glitter` | Hay oro en la celda actual **y** el agente no lo lleva consigo. |
| `bump` | El agente intentó avanzar y chocó contra una pared. |
| `scream` | La flecha disparada en el paso anterior mató al Wumpus. |

El agente **no** recibe su posición ni orientación como percepción directa: debe rastrear esa información internamente a partir de sus acciones.

---

## 3. Acciones disponibles

El agente puede ejecutar exactamente una acción por paso:

| Acción | Efecto |
|---|---|
| `moveForward` | Avanza una celda en la dirección actual. Si hay pared, produce `bump = true` y el agente no se mueve. |
| `turnLeft` | Gira 90° a la izquierda sin moverse. |
| `turnRight` | Gira 90° a la derecha sin moverse. |
| `grab` | Recoge el oro si está en la celda actual. |
| `shoot` | Lanza la única flecha disponible en línea recta en la dirección actual. La flecha viaja indefinidamente hasta chocar con una pared o atravesar al Wumpus. |
| `climb` | Sale de la cueva. Solo tiene efecto en la celda inicial `(N-1, 0)`. Si el agente lleva el oro, gana. |

---

## 4. Sistema de puntuación

La puntuación inicial es 0 y se modifica según:

| Evento | Cambio |
|---|---|
| Cada paso ejecutado | −1 |
| Disparar la flecha | −10 adicionales |
| Caer en foso o ser devorado | −1 000 |
| Salir con el oro | +1 000 |

Una partida exitosa típica maximiza la puntuación minimizando el número de pasos y disparos mientras logra recuperar el oro.

---

## 5. Base de conocimiento

La base de conocimiento (`AgentKnowledgeState`) es la representación interna que el agente mantiene del mundo a partir de sus observaciones. Se actualiza tras cada acción.

### Estructura

```typescript
interface AgentKnowledgeState {
  cells: Map<string, AgentCellKnowledge>;  // estado inferido de cada celda
  visitedOrder: Position[];                 // historial de celdas visitadas
  lastPercept: Percept | null;             // última percepción recibida
  wumpusLocated: Position | null;          // posición confirmada del Wumpus
}
```

Cada celda conocida tiene un estado (`CellKnowledge`) que es uno de:

| Estado | Significado |
|---|---|
| `unknown` | El agente no ha visitado ni inferido nada sobre esta celda. |
| `safe` | El agente sabe que esta celda no tiene Wumpus ni foso. |
| `visited` | El agente ha pisado esta celda y registró sus percepciones. |
| `possible-pit` | Existe al menos un vecino visitado con brisa que apunta a esta celda como posible foso. |
| `possible-wumpus` | Existe al menos un vecino visitado con hedor que apunta a esta celda como posible ubicación del Wumpus. |
| `confirmed-pit` | El agente ha confirmado lógicamente que hay un foso aquí. *(Reservado para uso futuro.)* |
| `confirmed-wumpus` | El agente ha confirmado lógicamente que el Wumpus está aquí. |

### Actualización de la base de conocimiento (`updateKB`)

Tras cada acción, el motor llama a `updateKB(kb, position, percept, size)`:

1. La celda actual se marca como `visited` y se almacenan sus percepciones.
2. Se procesan los vecinos inmediatos:
   - Si **no hay brisa ni hedor**: todos los vecinos desconocidos se marcan como `safe`.
   - Si hay **solo hedor**: los vecinos sin registro previo se marcan como `possible-wumpus`.
   - Si hay **solo brisa**: los vecinos sin registro previo se marcan como `possible-pit`.
   - Si hay **ambos**: los vecinos se marcan como `possible-pit` (marcador conservador de peligro).
3. Si la percepción incluye `scream`, el Wumpus murió: todas las celdas `possible-wumpus` y `confirmed-wumpus` se reconvierten a `safe`.
4. Se ejecuta el **motor de inferencia** sobre toda la base de conocimiento.

---

## 6. Motor de inferencia

Después de cada actualización de la KB, se ejecuta `runInference` en un bucle hasta que no haya más cambios. Este motor aplica dos tipos de razonamiento:

### 6.1 Eliminación de peligros confirmados como seguros

Para cada celda marcada como `possible-pit` o `possible-wumpus`, se consultan todos sus vecinos visitados:

- Una celda `possible-pit` se convierte en `safe` si **ninguno** de sus vecinos visitados reportó brisa.
- Una celda `possible-wumpus` se convierte en `safe` si **ninguno** de sus vecinos visitados reportó hedor.

Esta regla implementa el razonamiento: *"Si esta celda fuera un foso, al menos uno de mis vecinos ya visitados habría sentido brisa. Como ninguno la sintió, no puede haber un foso aquí."*

### 6.2 Localización del Wumpus por intersección

La función `inferWumpusLocation` recorre todas las celdas visitadas que tienen hedor y calcula la **intersección** de sus vecindades. Si exactamente una celda resulta ser candidata compartida por todas las fuentes de hedor y tiene estado `possible-wumpus` o `unknown`, esa celda se eleva a `confirmed-wumpus` y se registra en `kb.wumpusLocated`.

**Ejemplo:** Si el agente visita dos celdas con hedor cuyos únicos vecinos no seguros en común son `(1,2)`, entonces el Wumpus debe estar en `(1,2)`.

---

## 7. Algoritmo de búsqueda (BFS)

El agente usa **búsqueda en anchura (BFS)** para encontrar el camino más corto entre dos posiciones. La función tiene la firma:

```typescript
bfs(from, to, kb, size, extraAllow?: Status[]): Position[] | null
```

Por defecto, el BFS solo atraviesa celdas con estado `visited` o `safe`. El parámetro `extraAllow` permite incluir estados adicionales (como `unknown`, `possible-pit`, `possible-wumpus`) para los modos de exploración arriesgada.

El resultado es una lista ordenada de posiciones desde `from` hasta `to` (inclusivos). Si no hay camino, retorna `null`.

### Conversión de ruta a acciones (`pathToActions`)

Una vez obtenido el camino, se convierte en una secuencia de acciones concretas. Para cada par consecutivo de posiciones, se calcula la dirección necesaria y se insertan los giros requeridos antes del movimiento:

```
ruta: [(3,0) → (2,0) → (2,1)]
orientación inicial: Este

→ Para ir de (3,0) a (2,0): necesita mirar al Norte
  → turnLeft (Este → Norte)
  → moveForward
→ Para ir de (2,0) a (2,1): necesita mirar al Este
  → turnRight (Norte → Este)
  → moveForward

acciones: [turnLeft, moveForward, turnRight, moveForward]
```

---

## 8. Toma de decisiones del agente

El agente (`AgentAI`) implementa un sistema de **nueve prioridades ordenadas**. En cada paso, el agente evalúa las condiciones de cada prioridad en orden descendente y ejecuta la primera que aplique.

### Estado interno del agente

```typescript
class AgentAI {
  private plan: Action[];           // cola de acciones planificadas
  private lastFrontierSize: number; // tamaño de la frontera segura en el paso anterior
  private pendingShootDir: Direction | null; // dirección de disparo pendiente
}
```

### Invalidación del plan actual

Antes de evaluar las prioridades, el agente verifica si el plan vigente debe descartarse:

- **Bump percibido**: el agente chocó — cada paso del plan está desfasado. Se limpia el plan completo.
- **Scream percibido**: el Wumpus murió — la distribución de celdas seguras cambia. Se obliga un replan.
- **Cambio en la frontera segura**: si el número de celdas seguras no visitadas cambió respecto al paso anterior, se descarta el plan para recalcular con la información más reciente.

### Prioridad 1 — Recoger el oro

Si la percepción actual incluye `glitter`, el agente ejecuta `grab` inmediatamente, descartando cualquier plan previo.

### Prioridad 2 — Regresar a casa con el oro

Si el agente lleva el oro (`hasGold = true`):

- Si ya está en la celda inicial, ejecuta `climb` y termina.
- Si no, calcula la ruta más corta hacia `(N-1, 0)` mediante BFS sobre celdas seguras y visitadas.
- Fallback: si no hay ruta completamente segura, intenta una ruta que atraviese celdas `unknown` o `possible-pit`.

### Prioridad 3 — Completar disparo pendiente

Cuando el agente ha navegado hasta una posición de disparo previamente calculada (`pendingShootDir ≠ null` y el plan está vacío), esta prioridad se encarga de orientar al agente hacia la dirección objetivo y ejecutar el disparo.

### Prioridad 4 — Ejecutar plan existente

Si hay acciones en la cola del plan (`plan.length > 0`), se ejecuta la siguiente acción sin recalcular.

### Prioridad 5 — Disparar al Wumpus confirmado

Si el agente tiene la flecha, el Wumpus está vivo y su posición está confirmada (`kb.wumpusLocated ≠ null`):

1. Si el agente ya está alineado (misma fila o columna que el Wumpus), determina la dirección del disparo y ejecuta `shoot` o gira hacia esa dirección.
2. Si no está alineado, usa `findShootPos` para encontrar la celda segura/visitada más cercana desde la cual puede disparar. Planifica la navegación hasta esa celda y registra la dirección de disparo en `pendingShootDir`.

`findShootPos` escanea toda la fila y toda la columna del Wumpus buscando celdas `safe` o `visited` accesibles, y selecciona la que requiere el camino más corto.

### Prioridad 6 — Explorar la frontera segura

Si hay celdas marcadas como `safe` que el agente no ha visitado aún, calcula la ruta BFS más corta hacia la más cercana de ellas y la ejecuta.

### Prioridad 7 — Disparo especulativo

Cuando la frontera segura se agota pero el Wumpus sigue vivo y el agente tiene flecha, intenta un disparo especulativo hacia los candidatos de Wumpus (celdas adyacentes a celdas con hedor que no son seguras ni visitadas). La lógica sigue el mismo patrón de `findShootPos`. Si el disparo acierta, el grito liberará nuevas celdas seguras y el ciclo de exploración se reanudará.

### Prioridad 8 — Exploración arriesgada

Si no hay opciones seguras ni posibilidad de disparo, el agente evalúa la función `braveFrontier`:

1. Reúne todas las celdas `unknown`, `possible-pit` o `possible-wumpus` adyacentes al área explorada.
2. Las ordena por riesgo: `unknown` < `possible-pit` < `possible-wumpus`.
3. Dentro del mismo nivel de riesgo, prefiere la celda con más vecinos seguros/visitados (más contexto → menos riesgo real).
4. Se abstiene de entrar en celdas `possible-wumpus` si ya no tiene flecha.

El BFS para este modo incluye `unknown`, `possible-pit` y `possible-wumpus` como estados transitables.

### Prioridad 9 — Rendirse y regresar

Si ninguna de las prioridades anteriores produjo un plan, el agente vuelve a casa:

- Intenta primero una ruta completamente segura.
- Si no existe, usa la ruta con riesgo mínimo (incluye `unknown` y `possible-pit`).
- Si está en casa, ejecuta `climb`.
- Último recurso: `turnRight` (acción nula que evita bloquear el bucle de juego).

---

## 9. Ciclo completo de ejecución

El siguiente diagrama resume el flujo de un paso completo:

```
┌─────────────────────────────────────────────────────┐
│                    PASO DEL AGENTE                  │
└─────────────────────────────────────────────────────┘
         │
         ▼
  ┌─────────────┐
  │ Recibir     │  percept = { stench, breeze, glitter, bump, scream }
  │ percepción  │
  └──────┬──────┘
         │
         ▼
  ┌─────────────┐
  │ Actualizar  │  updateKB(kb, pos, percept, size)
  │    KB       │  → marcar visitada, inferir vecinos
  └──────┬──────┘  → runInference() en bucle
         │
         ▼
  ┌─────────────┐
  │ Invalidar   │  bump? → limpiar plan
  │ plan si     │  scream? → limpiar plan
  │ necesario   │  frontera cambió? → limpiar plan
  └──────┬──────┘
         │
         ▼
  ┌─────────────────────────────────────────────────────┐
  │            EVALUAR PRIORIDADES (P1 → P9)            │
  │                                                     │
  │  P1: glitter → grab                                 │
  │  P2: tiene oro → ir a casa → climb                  │
  │  P3: disparo pendiente → girar/disparar             │
  │  P4: plan existente → ejecutar siguiente acción     │
  │  P5: Wumpus confirmado → navegar/disparar           │
  │  P6: frontera segura → explorar                     │
  │  P7: disparo especulativo                           │
  │  P8: exploración arriesgada (braveFrontier)         │
  │  P9: rendirse y regresar a casa                     │
  └──────┬──────────────────────────────────────────────┘
         │
         ▼
  ┌─────────────┐
  │  Ejecutar   │  processAction(state, action)
  │   acción    │  → nueva GameState + percept resultado
  └─────────────┘
```

---

## 10. Generación del mundo

El mundo se genera aleatoriamente con las siguientes reglas de seguridad (`generateWorld`):

1. **Celda inicial protegida**: la celda `(N-1, 0)` y sus vecinos inmediatos nunca reciben Wumpus ni fosos, garantizando que el agente siempre tenga al menos un primer paso seguro.
2. **Wumpus**: se coloca en una celda aleatoria fuera del área protegida.
3. **Fosos**: se colocan aleatoriamente en ~18% de las celdas no protegidas y no ocupadas por el Wumpus (mínimo 2 fosos).
4. **Oro**: se coloca en una celda aleatoria que no sea la inicial ni contenga foso ni Wumpus.
5. **Percepciones derivadas**: el hedor y la brisa se calculan automáticamente como predicados sobre los vecinos de cada celda.

El agente comienza con la celda `(N-1, 0)` marcada como `safe` en su KB antes del primer paso.

---

## 11. Limitaciones conocidas

| Limitación | Descripción |
|---|---|
| **Una sola flecha** | El agente dispone de exactamente un disparo por partida. Si el disparo especulativo falla, no queda ninguna herramienta activa contra el Wumpus. |
| **Inferencia parcial de fosos** | El motor de inferencia actual no localiza fosos con la misma precisión que localiza al Wumpus. La lógica de intersección se aplica solo al Wumpus. |
| **Celdas inaccesibles** | En mundos grandes con alta densidad de fosos, pueden existir regiones del mapa completamente rodeadas de peligros sin camino seguro. El agente no puede alcanzarlas aunque el oro esté ahí. |
| **Exploración arriesgada sin memoria de riesgo** | En la P8, el agente elige la celda menos peligrosa según el tipo de estado, pero no mantiene probabilidades explícitas. Dos celdas `possible-pit` con diferente número de brisas vecinas reciben el mismo puntaje de riesgo. |
| **Sin planificación anticipada** | El agente es reactivo: replanifica en cada paso en lugar de construir un plan global. Esto puede generar rutas subóptimas cuando la KB tiene suficiente información para una estrategia más eficiente. |
