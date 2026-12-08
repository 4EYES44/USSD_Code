/// <reference types="jest" />

import { buildUssdCode, jawwalPay, type RecipientType } from './catalogue';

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
