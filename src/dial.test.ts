/// <reference types="jest" />

import { ussdTelUrl } from './dial';

test('encodes # so a balance code survives in a tel URL', () => {
  expect(ussdTelUrl('*110*3#')).toBe('tel:*110*3%23');
});
