/// <reference types="jest" />

import { buildBalanceCode, buildUssdCode, jawwalPay, palPay, type RecipientType } from './catalogue';

const jawwalPayTransfers: readonly (readonly [RecipientType, string])[] = [
  ['friend', '*110*1*0599123456*50*1234#'],
  ['merchant', '*110*2*0599123456*50*1234#'],
];

test.each(jawwalPayTransfers)(
  'JawwalPay %s transfer builds the dial code',
  (recipientType, expected) => {
    expect(
      buildUssdCode(jawwalPay, {
        recipient: '0599123456',
        amount: '50',
        pin: '1234',
        recipientType,
      }),
    ).toBe(expected);
  },
);

const palPayTransfers: readonly (readonly [RecipientType, string])[] = [
  ['friend', '*370*1*1*0599123456*50#'],
  ['merchant', '*370*2*1*0599123456*50#'],
];

test.each(palPayTransfers)(
  'PalPay %s transfer builds the dial code',
  (recipientType, expected) => {
    expect(
      buildUssdCode(palPay, {
        recipient: '0599123456',
        amount: '50',
        recipientType,
      }),
    ).toBe(expected);
  },
);

test('JawwalPay balance check builds *110*3#', () => {
  expect(buildBalanceCode(jawwalPay)).toBe('*110*3#');
});

test('PalPay has no balance check code', () => {
  expect(buildBalanceCode(palPay)).toBeUndefined();
});
