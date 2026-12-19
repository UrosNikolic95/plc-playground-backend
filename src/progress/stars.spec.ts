import { starsFor } from './stars';

describe('starsFor', () => {
  it('gives 3 stars with no budget', () => expect(starsFor(9999, 0)).toBe(3));
  it('gives 3 stars at or under budget', () => {
    expect(starsFor(340, 340)).toBe(3);
    expect(starsFor(100, 340)).toBe(3);
  });
  it('gives 2 stars up to 20 % over', () => {
    expect(starsFor(341, 340)).toBe(2);
    expect(starsFor(408, 340)).toBe(2);
  });
  it('gives 1 star beyond 20 % over', () => expect(starsFor(409, 340)).toBe(1));
});
