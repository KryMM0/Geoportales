"use client";

type Item = {
  etiqueta: string;
  valor: string;
  detalle?: string;
  color?: string;
};

export default function Indicadores({ items }: { items: Item[] }) {
  return (
    <div className="grid grid-cols-2 gap-2 border-b border-stone-200 bg-white px-3 py-2 sm:grid-cols-4">
      {items.map((i) => (
        <div key={i.etiqueta} className="rounded-lg bg-stone-50 px-3 py-2">
          <p className="text-[10px] font-medium uppercase tracking-wide text-stone-500">
            {i.etiqueta}
          </p>
          <p className="flex items-center gap-1.5 text-sm font-semibold tabular-nums text-stone-900">
            {i.color ? (
              <span
                className="inline-block h-2.5 w-2.5 shrink-0 rounded-full"
                style={{ background: i.color }}
              />
            ) : null}
            <span className="truncate">{i.valor}</span>
          </p>
          {i.detalle ? (
            <p className="truncate text-[10px] text-stone-500">{i.detalle}</p>
          ) : null}
        </div>
      ))}
    </div>
  );
}
