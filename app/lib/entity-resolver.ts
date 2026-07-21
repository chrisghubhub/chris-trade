import { stocks } from "./demo-data";

function normalize(value: string) {
  return value.trim().toLocaleLowerCase().replace(/[\s·._-]+/g, "");
}

const aliases = stocks.flatMap((stock) => [stock.symbol, stock.name, ...stock.aliases].map((alias) => ({ alias, normalized: normalize(alias), stock })));

export function resolveEntities(text: string) {
  const normalized = normalize(text);
  const matches = aliases
    .map((entry) => ({ ...entry, index: normalized.indexOf(entry.normalized) }))
    .filter((entry) => entry.index >= 0)
    .sort((a, b) => a.index - b.index || b.normalized.length - a.normalized.length);
  return [...new Map(matches.map((entry) => [entry.stock.symbol, entry.stock])).values()];
}

export function isBareEntity(text: string) {
  const normalized = normalize(text);
  return aliases.some((entry) => entry.normalized === normalized);
}
