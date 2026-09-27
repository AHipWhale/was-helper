// Reference data: the program table from the manual of the LG GC3M108N3,
// section "algemene programma's", copied by the owner. See SPEC.md §4.6.
//
// These are fixed measurements from the manual, not user settings. They are
// kept apart from WashProgram, which the user edits, and linked to it through
// WashProgram.referenceKey, which survives a rename.
//
// Values are copied literally. Nothing is corrected, rounded or interpolated:
// a combination that is not in the table (e.g. Katoen at 40 °C without
// Intensief) is unknown, not derived from its neighbours.
//
// The planner does not use this data.

export type ProgramReferenceKey =
  | 'lg-gc3m108n3/cotton'
  | 'lg-gc3m108n3/mix'
  | 'lg-gc3m108n3/snelwas-30'
  | 'lg-gc3m108n3/eco-40-60';

export interface ProgramReferenceRow {
  referenceKey: ProgramReferenceKey;
  // Row label exactly as printed in the manual.
  manualLabel: string;
  // Temperature setting chosen on the machine for this measurement, when the
  // manual states one. null when it does not: Mix and Snelwas 30 give no
  // setting, and Eco 40-60 has no setting of its own (see below).
  settingTempC: number | null;
  // Extra option on top of the program, as in "Katoen 40 ℃ + Intensief".
  option: 'intensive' | null;
  // Column kg: "geladen wasgoed", the load used for this measurement.
  loadKg: number;
  // Column u:mm: "programmaduur", as printed, and the same in minutes.
  duration: string;
  durationMinutes: number;
  // Column kWh: "energieverbruik".
  energyKWh: number;
  // Column Liters: "waterverbruik".
  waterLiters: number;
  // Column ℃: "maximumtemperatuur in het behandelde wasgoed". This is the
  // temperature the laundry actually reaches, NOT a temperature setting:
  // Eco 40-60 is set to 40 or 60 and reaches 45; Katoen 60 reaches 53.
  // Never put this value in WashProgram.tempOptions, and never let the planner
  // compare it with a label maximum.
  reachedTempC: number;
  // Column rpm: "selecteerbare maximale centrifugeersnelheid".
  maxSpinRpm: number;
  // Column %: "vocht over aan het einde van de centrifugefase".
  residualMoisturePercent: number;
}

export const LG_GC3M108N3_REFERENCE: readonly ProgramReferenceRow[] = [
  {
    referenceKey: 'lg-gc3m108n3/cotton',
    manualLabel: 'Katoen 20 ℃',
    settingTempC: 20,
    option: null,
    loadKg: 8,
    duration: '2:17',
    durationMinutes: 137,
    energyKWh: 0.253,
    waterLiters: 84.2,
    reachedTempC: 22,
    maxSpinRpm: 1350,
    residualMoisturePercent: 49.5,
  },
  {
    referenceKey: 'lg-gc3m108n3/cotton',
    manualLabel: 'Katoen 60 ℃',
    settingTempC: 60,
    option: null,
    loadKg: 8,
    duration: '3:48',
    durationMinutes: 228,
    energyKWh: 1.813,
    waterLiters: 84.2,
    reachedTempC: 53,
    maxSpinRpm: 1350,
    residualMoisturePercent: 49.5,
  },
  {
    referenceKey: 'lg-gc3m108n3/mix',
    manualLabel: 'Mix',
    settingTempC: null,
    option: null,
    loadKg: 4,
    duration: '1:21',
    durationMinutes: 81,
    energyKWh: 0.454,
    waterLiters: 58.5,
    reachedTempC: 34,
    maxSpinRpm: 1000,
    residualMoisturePercent: 61.9,
  },
  {
    referenceKey: 'lg-gc3m108n3/snelwas-30',
    manualLabel: 'Snelwas 30',
    settingTempC: null,
    option: null,
    loadKg: 2,
    duration: '0:30',
    durationMinutes: 30,
    energyKWh: 0.169,
    waterLiters: 45.5,
    reachedTempC: 29,
    maxSpinRpm: 800,
    residualMoisturePercent: 80.5,
  },
  {
    // Intensief is an option on top of Katoen, not a program of its own:
    // stated by the manual and confirmed on the machine's dial.
    referenceKey: 'lg-gc3m108n3/cotton',
    manualLabel: 'Katoen 40 ℃ + Intensief',
    settingTempC: 40,
    option: 'intensive',
    loadKg: 8,
    duration: '3:58',
    durationMinutes: 238,
    energyKWh: 1.004,
    waterLiters: 110.1,
    reachedTempC: 35,
    maxSpinRpm: 1350,
    residualMoisturePercent: 49.5,
  },
  // Eco 40-60 cleans normally soiled cotton declared washable at 40 °C or
  // 60 °C, in the same cycle, and is the program that makes compliance with
  // EU ecodesign regulation 2019/2023 measurable. It is measured at a full,
  // half and quarter load.
  {
    referenceKey: 'lg-gc3m108n3/eco-40-60',
    manualLabel: 'Eco 40-60 (vol)',
    settingTempC: null,
    option: null,
    loadKg: 8,
    duration: '3:38',
    durationMinutes: 218,
    energyKWh: 1.18,
    waterLiters: 59.0,
    reachedTempC: 45,
    maxSpinRpm: 1350,
    residualMoisturePercent: 53.0,
  },
  {
    referenceKey: 'lg-gc3m108n3/eco-40-60',
    manualLabel: 'Eco 40-60 (helft)',
    settingTempC: null,
    option: null,
    loadKg: 4,
    duration: '2:47',
    durationMinutes: 167,
    energyKWh: 0.678,
    waterLiters: 45.0,
    reachedTempC: 38,
    // 1360 as printed in the manual; the other rows say 1350. Not corrected.
    maxSpinRpm: 1360,
    residualMoisturePercent: 53.0,
  },
  {
    referenceKey: 'lg-gc3m108n3/eco-40-60',
    manualLabel: 'Eco 40-60 (kwart)',
    settingTempC: null,
    option: null,
    loadKg: 2,
    duration: '2:43',
    durationMinutes: 163,
    energyKWh: 0.275,
    waterLiters: 39.0,
    reachedTempC: 25,
    // 1360 as printed in the manual; the other rows say 1350. Not corrected.
    maxSpinRpm: 1360,
    residualMoisturePercent: 53.0,
  },
];

// All measured rows for one program. Empty when the manual has none.
export function referenceRowsFor(
  key: ProgramReferenceKey,
  rows: readonly ProgramReferenceRow[] = LG_GC3M108N3_REFERENCE,
): ProgramReferenceRow[] {
  return rows.filter((r) => r.referenceKey === key);
}
