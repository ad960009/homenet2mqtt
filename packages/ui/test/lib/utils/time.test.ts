import { describe, it, expect } from 'vitest';
import { formatLocalDateTime } from '../../../src/lib/utils/time.js';

describe('time utils', () => {
  describe('formatLocalDateTime', () => {
    it('formats date object to YYYY-MM-DD HH:mm:ss in local time', () => {
      const date = new Date(2026, 8, 2, 17, 30, 45); // Sep 2, 2026 17:30:45
      const formatted = formatLocalDateTime(date);
      expect(formatted).toBe('2026-09-02 17:30:45');
    });

    it('handles invalid date input gracefully', () => {
      expect(formatLocalDateTime('invalid-date')).toBe('invalid-date');
    });
  });
});
