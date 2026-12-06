import type { Lang } from '../../data/types';
import { toDigits } from '../../lib/format';

export { fmtNum, relTime } from '../../lib/format';

/** FDI number shown in the current UI digits. */
export const toothLabelSafe = (fdi: number, lang: Lang) => toDigits(fdi, lang);

/** Builds a CSV file (UTF-8 with BOM so Excel shows Persian correctly). */
export function toCsv(rows: (string | number)[][]) {
  return '﻿' + rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
}
