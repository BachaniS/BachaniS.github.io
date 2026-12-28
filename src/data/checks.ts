/**
 * Sales in the month each COVID check went out, as a percent change from February 2020, seasonally adjusted.
 * From the study’s own output: github.com/BachaniS/data-story, `python -m src.checks`.
 */
export const checks = [
  { name: 'Survival', amount: '$1,200', month: 'April 2020' },
  { name: 'Stabilizer', amount: '$600', month: 'January 2021' },
  { name: 'Splurge', amount: '$1,400', month: 'March 2021' },
];

export interface Store {
  name: string;
  change: [number, number, number];
}

export const stores: Store[] = [
  { name: 'Groceries', change: [10.73, 9.61, 10.51] },
  { name: 'Online', change: [23.09, 40.15, 44.69] },
  { name: 'Building, garden', change: [-0.85, 20.99, 31.60] },
  { name: 'General stores', change: [-7.85, 6.45, 9.60] },
  { name: 'Health, pharmacy', change: [-10.54, 1.99, 9.78] },
  { name: 'Gas', change: [-34.97, -1.44, 11.90] },
  { name: 'Cars, parts', change: [-36.59, 11.14, 25.95] },
  { name: 'Other shops', change: [-39.10, 5.32, 15.24] },
  { name: 'Clothing', change: [-87.60, -8.80, 6.66] },
  { name: 'Hobbies, sport', change: [-44.62, 26.52, 38.21] },
  { name: 'Electronics', change: [-54.30, -1.00, 11.70] },
  { name: 'Restaurants', change: [-54.38, -14.45, -5.02] },
  { name: 'Furniture', change: [-61.25, 15.26, 17.05] },
];

export const allRetail: Store['change'] = [-22.18, 8.52, 17.13];
