import { describe, expect, it } from 'vitest';
import { formatCentsDisplay } from './format';

describe('formatCentsDisplay', () => {
  it('formats integer USD cents accurately across display currencies', () => {
    expect(formatCentsDisplay('500000', 'USD')).toBe('USD 5,000.00');
    expect(formatCentsDisplay('100000', 'EUR')).toBe('EUR 920.00');
    expect(formatCentsDisplay('10000', 'TRY')).toBe('TRY 3,500.00');
    expect(formatCentsDisplay(undefined, 'USD')).toBe('—');
  });
});
