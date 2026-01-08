export function cleanNullableString(value?: string | null) {
  if (value === undefined || value === null) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length ? trimmed : null;
}

export function cleanStringArray(values?: string[] | null) {
  if (!values) {
    return null;
  }

  const cleaned = values
    .map((value) => value.trim())
    .filter((value) => value.length);

  return cleaned.length ? cleaned : null;
}

export function buildMakeModelPairs(
  makes?: string[] | null,
  models?: string[] | null,
) {
  if (!makes?.length || !models?.length) {
    return null;
  }

  const combos = new Set<string>();

  for (const make of makes) {
    for (const model of models) {
      const combo = `${make.trim()} ${model.trim()}`.trim();
      if (combo) {
        combos.add(combo);
      }
    }
  }

  return combos.size ? Array.from(combos) : null;
}
