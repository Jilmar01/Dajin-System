/**
 * Genera automáticamente el siguiente código secuencial con el formato PREFIJO-0001.
 * Busca el número más alto entre los códigos existentes que usan el mismo prefijo
 * y devuelve el siguiente, evitando duplicados.
 */
export function generateNextCode(prefix: string, existingCodes: (string | null | undefined)[], digits = 4): string {
  const normalizedPrefix = prefix.toUpperCase();
  const pattern = new RegExp(`^${normalizedPrefix}-(\\d+)$`, 'i');
  const used = new Set(existingCodes.filter(Boolean).map((code) => code!.trim().toUpperCase()));

  const highest = existingCodes.reduce((max, code) => {
    const match = pattern.exec(code?.trim() ?? '');
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);

  let next = highest + 1;
  let candidate = `${normalizedPrefix}-${String(next).padStart(digits, '0')}`;
  while (used.has(candidate)) {
    next++;
    candidate = `${normalizedPrefix}-${String(next).padStart(digits, '0')}`;
  }
  return candidate;
}

/** Prefijos usados para los códigos de cada módulo. */
export const CODE_PREFIX = {
  asset: 'ACT',
  category: 'CAT',
  department: 'DEP',
} as const;
