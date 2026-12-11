/// <reference types="jest" />

import {
  addRecent,
  clearRecent,
  maxRecent,
  parseRecent,
  removeRecent,
  type RecentTransfer,
} from './recent';

const base: RecentTransfer = {
  walletId: 'jawwalpay',
  recipient: '0599123456',
  amount: '50',
  recipientType: 'friend',
};

test('puts the newest transfer first', () => {
  const next = { ...base, amount: '20' };

  expect(addRecent(addRecent([], base), next)).toEqual([next, base]);
});

test('keeps the last 10', () => {
  let list: RecentTransfer[] = [];
  for (let amount = 1; amount <= maxRecent + 2; amount += 1) {
    list = addRecent(list, { ...base, amount: String(amount) });
  }

  expect(maxRecent).toBe(10);
  expect(list.map((item) => item.amount)).toEqual([
    '12',
    '11',
    '10',
    '9',
    '8',
    '7',
    '6',
    '5',
    '4',
    '3',
  ]);
});

test('moves a repeated transfer to the top instead of duplicating it', () => {
  const other = { ...base, recipient: '0569000000' };
  const list = addRecent(addRecent([], base), other);

  expect(addRecent(list, { ...base })).toEqual([base, other]);
});

test.each<[string, Partial<RecentTransfer>]>([
  ['recipient', { recipient: '0569000000' }],
  ['amount', { amount: '51' }],
  ['wallet', { walletId: 'palpay' }],
  ['recipient type', { recipientType: 'merchant' }],
])('a different %s is a separate entry', (_, change) => {
  expect(addRecent([base], { ...base, ...change })).toHaveLength(2);
});

test('never keeps a PIN, even when handed one', () => {
  const withPin = { ...base, pin: '1234' };

  expect(addRecent([], withPin)).toStrictEqual([base]);
  expect(parseRecent(JSON.stringify([withPin]))).toStrictEqual([base]);
});

test('removes one entry and leaves the rest in order', () => {
  const first = { ...base, amount: '1' };
  const last = { ...base, amount: '3' };

  expect(removeRecent([first, base, last], { ...base })).toEqual([first, last]);
});

test('clears the list', () => {
  expect(clearRecent()).toEqual([]);
});

test('reads back a saved list', () => {
  const list = addRecent([base], { walletId: 'palpay', recipient: '0569000000', amount: '5' });

  expect(parseRecent(JSON.stringify(list))).toStrictEqual(list);
});

test.each([null, '', 'not json', '{}', '5', '[null, 1, "x"]'])('reads %p as empty', (json) => {
  expect(parseRecent(json)).toEqual([]);
});

test('drops saved entries it cannot use', () => {
  const saved = [
    { ...base, walletId: 'gone' },
    { ...base, amount: 50 },
    { ...base, recipientType: 'shop' },
    base,
  ];

  expect(parseRecent(JSON.stringify(saved))).toEqual([base]);
});
