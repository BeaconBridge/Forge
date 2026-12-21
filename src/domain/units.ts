import type { Load, WeightUnit } from './models/types';

export const KG_PER_LB = 0.45359237;
/** Tolerance for record/goal comparisons, in kg (05 §3). */
export const KG_EPSILON = 1e-8;

export function toKg(value: number, unit: WeightUnit): number {
  return unit === 'kg' ? value : value * KG_PER_LB;
}
export function fromKg(kg: number, unit: WeightUnit): number {
  return unit === 'kg' ? kg : kg / KG_PER_LB;
}

export function makeLoad(enteredValue: number, enteredUnit: WeightUnit): Load {
  return { kg: toKg(enteredValue, enteredUnit), enteredValue, enteredUnit };
}

/**
 * Value of a load in the requested display unit. If the load was entered in that unit
 * the original number is returned untouched, so toggling units never loses precision.
 */
export function loadIn(load: Load, unit: WeightUnit): number {
  return load.enteredUnit === unit ? load.enteredValue : fromKg(load.kg, unit);
}

export const geq = (a: number, b: number) => a >= b - KG_EPSILON;
export const gt = (a: number, b: number) => a > b + KG_EPSILON;
export const approxEq = (a: number, b: number) => Math.abs(a - b) <= KG_EPSILON;

export function formatNumber(n: number, decimals = 1): string {
  const f = n.toFixed(decimals);
  return decimals > 0 ? f.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '') : f;
}
export function formatWeight(kg: number, unit: WeightUnit): string {
  return `${formatNumber(fromKg(kg, unit), 1)} ${unit}`;
}
export function formatVolume(kgReps: number, unit: WeightUnit): string {
  return `${Math.round(fromKg(kgReps, unit)).toLocaleString('en-US')} ${unit}·reps`;
}
