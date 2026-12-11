/// <reference types="jest" />

import { normalisePhone } from './phone';

const normalised: readonly (readonly [string, string])[] = [
  ['0599123456', '0599123456'],
  ['0599 123 456', '0599123456'],
  ['059-912-3456', '0599123456'],
  ['(059) 912.3456', '0599123456'],
  ['+970 59 912 3456', '0599123456'],
  ['00970599123456', '0599123456'],
  ['970599123456', '0599123456'],
  ['+972-56-912-3456', '0569123456'],
  ['00972 56 912 3456', '0569123456'],
  ['972569123456', '0569123456'],
  ['+970 0599 123 456', '0599123456'],
  ['‎+970 59 912 3456‏', '0599123456'],
  ['٠٥٩٩١٢٣٤٥٦', '0599123456'],
];

test.each(normalised)('%j is normalised to %s', (raw, expected) => {
  expect(normalisePhone(raw)).toBe(expected);
});

const leftAsDigits: readonly (readonly [string, string])[] = [
  ['+970 2 298 7654', '97022987654'],
  ['+1 (212) 555-0100', '12125550100'],
  ['059912345', '059912345'],
  ['', ''],
];

test.each(leftAsDigits)('%j is not turned into a local mobile number', (raw, expected) => {
  expect(normalisePhone(raw)).toBe(expected);
});
