/// <reference types="jest" />

import { jawwalPay, palPay } from './catalogue';
import { digitsOnly, recipientJustCompleted, validateTransfer } from './validation';

const complete = {
  recipient: '0599123456',
  amount: '50',
  pin: '1234',
};

test('a complete JawwalPay transfer is valid', () => {
  expect(validateTransfer(jawwalPay, complete)).toEqual({ valid: true });
});

test('a PalPay transfer is valid without a PIN', () => {
  expect(validateTransfer(palPay, { recipient: '0599123456', amount: '50', pin: '' })).toEqual({
    valid: true,
  });
});

const rejectedRecipients: readonly (readonly [string, string])[] = [
  ['', 'رقم المستلم مطلوب'],
  ['059912345', 'يجب أن يتكون من 10 أرقام ويبدأ بـ 05'],
  ['05991234567', 'يجب أن يتكون من 10 أرقام ويبدأ بـ 05'],
  ['0699123456', 'يجب أن يتكون من 10 أرقام ويبدأ بـ 05'],
  ['05ab123456', 'يجب أن يتكون من 10 أرقام ويبدأ بـ 05'],
];

test.each(rejectedRecipients)('recipient %j is rejected: %s', (recipient, message) => {
  const result = validateTransfer(jawwalPay, { ...complete, recipient });
  expect(result.recipient).toBe(message);
  expect(result.valid).toBe(false);
});

const rejectedAmounts: readonly (readonly [string, string])[] = [
  ['', 'المبلغ مطلوب'],
  ['0', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['00', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['0.0', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['abc', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['1.2.3', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['.5', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['1.', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['0.5', 'يجب أن يكون المبلغ أكبر من صفر'],
  ['10.25', 'يجب أن يكون المبلغ أكبر من صفر'],
];

test.each(rejectedAmounts)('amount %j is rejected: %s', (amount, message) => {
  const result = validateTransfer(palPay, { recipient: '0599123456', amount, pin: '' });
  expect(result.amount).toBe(message);
  expect(result.valid).toBe(false);
});

const acceptedAmounts = ['1', '50', '007'];

test.each(acceptedAmounts)('amount %s is accepted', (amount) => {
  const result = validateTransfer(palPay, { recipient: '0599123456', amount, pin: '' });
  expect(result.amount).toBeUndefined();
  expect(result.valid).toBe(true);
});

const keptDigits: readonly (readonly [string, string])[] = [
  ['05-99 12.3', '0599123'],
  ['٥٠.٥', '505'],
];

test.each(keptDigits)('digitsOnly(%j) keeps %j', (raw, expected) => {
  expect(digitsOnly(raw)).toBe(expected);
});

const recipientAdvance: readonly (readonly [string, string, boolean])[] = [
  ['059912345', '0599123456', true],
  ['', '0599123456', true],
  ['0599123456', '0599123456', false],
  ['069912345', '0699123456', false],
  ['0599123456', '059912345', false],
];

test.each(recipientAdvance)(
  'recipientJustCompleted(%j, %j) is %s',
  (previous, next, advances) => {
    expect(recipientJustCompleted(previous, next)).toBe(advances);
  },
);

test('JawwalPay rejects a missing PIN', () => {
  const result = validateTransfer(jawwalPay, { ...complete, pin: '' });
  expect(result.pin).toBe('الرقم السري مطلوب');
  expect(result.valid).toBe(false);
});

test('invalid fields are reported together', () => {
  expect(validateTransfer(jawwalPay, { recipient: '', amount: '0', pin: '' })).toEqual({
    recipient: 'رقم المستلم مطلوب',
    amount: 'يجب أن يكون المبلغ أكبر من صفر',
    pin: 'الرقم السري مطلوب',
    valid: false,
  });
});
