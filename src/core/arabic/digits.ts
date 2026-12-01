/**
 * Digit conversion and deterministic number formatting.
 *
 * `Intl.NumberFormat('ar')` gives different digits and separators depending on the
 * ICU data shipped with Node or Chrome, so renders could differ between machines.
 * These helpers format numbers the same way everywhere.
 */

export type DigitStyle = 'arabic' | 'latin';

export const ARABIC_INDIC_DIGITS = '٠١٢٣٤٥٦٧٨٩';
export const EXTENDED_ARABIC_INDIC_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

/** U+066B ARABIC DECIMAL SEPARATOR */
export const ARABIC_DECIMAL_SEPARATOR = '٫';
/** U+066C ARABIC THOUSANDS SEPARATOR */
export const ARABIC_THOUSANDS_SEPARATOR = '٬';
/** U+066A ARABIC PERCENT SIGN */
export const ARABIC_PERCENT_SIGN = '٪';

/** U+2212 MINUS SIGN: unlike a hyphen, bidi reordering never separates it from the number. */
export const MINUS_SIGN = String.fromCharCode(0x2212);

export const toArabicIndicDigits = (text: string): string =>
  text.replace(/[0-9]/g, (d) => ARABIC_INDIC_DIGITS[Number(d)] ?? d);

export const toLatinDigits = (text: string): string =>
  text
    .replace(/[\u0660-\u0669]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[\u06F0-\u06F9]/g, (d) => String(d.charCodeAt(0) - 0x06f0));

export const convertDigits = (text: string, style: DigitStyle): string =>
  style === 'arabic' ? toArabicIndicDigits(toLatinDigits(text)) : toLatinDigits(text);

export type FormatNumberOptions = {
  readonly digits?: DigitStyle;
  /** Fixed number of decimals. Default 0. */
  readonly decimals?: number;
  /** Insert thousands separators. Default `true`. */
  readonly grouping?: boolean;
};

/**
 * Format a number with Arabic-Indic (`٢٬٥٠٠٫٥`) or Latin (`2,500.5`) digits.
 * Negative numbers use U+2212 MINUS SIGN so the sign never gets separated by bidi reordering.
 */
export const formatNumber = (value: number, options: FormatNumberOptions = {}): string => {
  const {digits = 'arabic', decimals = 0, grouping = true} = options;
  if (!Number.isFinite(value)) return '—';
  const safeDecimals = Math.max(0, Math.min(10, Math.floor(decimals)));
  const fixed = Math.abs(value).toFixed(safeDecimals);
  const [intPart = '0', fracPart] = fixed.split('.');
  const thousands = digits === 'arabic' ? ARABIC_THOUSANDS_SEPARATOR : ',';
  const decimalSep = digits === 'arabic' ? ARABIC_DECIMAL_SEPARATOR : '.';
  const grouped = grouping ? intPart.replace(/\B(?=(\d{3})+(?!\d))/g, thousands) : intPart;
  const isNegative = value < 0 && Number(fixed) !== 0;
  const body = fracPart ? `${grouped}${decimalSep}${fracPart}` : grouped;
  const signed = isNegative ? `${MINUS_SIGN}${body}` : body;
  return digits === 'arabic' ? toArabicIndicDigits(signed) : signed;
};
