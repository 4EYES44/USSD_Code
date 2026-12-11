/// <reference types="jest" />

import {
  addFavourite,
  findFavourite,
  parseFavourites,
  removeFavourite,
  updateFavourite,
  validateFavourite,
  type Favourite,
} from './favourites';

const ali: Favourite = { name: 'علي', recipient: '0599123456' };
const sara: Favourite = { name: 'سارة', recipient: '0569000000' };

test('adds at the end, so the list keeps its order', () => {
  expect(addFavourite(addFavourite([], ali), sara)).toEqual([ali, sara]);
});

test('trims the name and keeps the known fields only', () => {
  const noisy = { ...ali, name: '  علي ', pin: '1234' };

  expect(addFavourite([], noisy)).toStrictEqual([ali]);
});

test('never saves the same number twice', () => {
  expect(addFavourite([ali], { ...ali, name: 'آخر' })).toEqual([ali]);
});

test('finds a favourite by its number', () => {
  expect(findFavourite([ali, sara], sara.recipient)).toBe(sara);
  expect(findFavourite([ali], sara.recipient)).toBeUndefined();
});

test('edits name and number in place', () => {
  const changed = { name: 'علي الكبير', recipient: '0599000000' };

  expect(updateFavourite([ali, sara], ali.recipient, changed)).toEqual([changed, sara]);
});

test('refuses an edit that takes the number of another favourite', () => {
  const clash = { ...ali, recipient: sara.recipient };

  expect(updateFavourite([ali, sara], ali.recipient, clash)).toEqual([ali, sara]);
});

test('removes by number', () => {
  expect(removeFavourite([ali, sara], ali.recipient)).toEqual([sara]);
});

test.each<[string, string, string | undefined, string | undefined]>([
  ['علي', '0599123456', undefined, undefined],
  ['', '0599123456', 'الاسم مطلوب', undefined],
  ['   ', '', 'الاسم مطلوب', 'رقم المستلم مطلوب'],
  ['علي', '0699123456', undefined, 'يجب أن يتكون من 10 أرقام ويبدأ بـ 05'],
])('validates name %j and number %j', (name, recipient, nameError, numberError) => {
  const result = validateFavourite({ name, recipient });

  expect(result.name).toBe(nameError);
  expect(result.recipient).toBe(numberError);
  expect(result.valid).toBe(nameError === undefined && numberError === undefined);
});

test('reads back a saved list', () => {
  expect(parseFavourites(JSON.stringify([ali, sara]))).toStrictEqual([ali, sara]);
});

test.each([null, '', 'not json', '{}', '5', '[null, 1, "x"]'])('reads %p as empty', (json) => {
  expect(parseFavourites(json)).toEqual([]);
});

test('drops saved entries it cannot use, including repeated numbers', () => {
  const saved = [
    { ...ali, name: '' },
    { ...ali, recipient: '123' },
    { ...ali, name: 5 },
    ali,
    { ...ali, name: 'مكرر' },
    sara,
  ];

  expect(parseFavourites(JSON.stringify(saved))).toEqual([ali, sara]);
});
