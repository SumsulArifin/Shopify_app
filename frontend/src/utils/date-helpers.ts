import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import weekOfYear from 'dayjs/plugin/weekOfYear';
import isoWeek from 'dayjs/plugin/isoWeek';

dayjs.extend(isSameOrAfter);
dayjs.extend(isSameOrBefore);
dayjs.extend(weekOfYear);
dayjs.extend(isoWeek);

export type Period = 'today' | '7days' | '30days' | '90days' | '12months' | 'custom';

export function getPeriodRange(period: Period): { startDate: string; endDate: string } {
  const now = dayjs();
  const endDate = now.format('YYYY-MM-DD');

  switch (period) {
    case 'today':
      return { startDate: now.format('YYYY-MM-DD'), endDate };
    case '7days':
      return { startDate: now.subtract(7, 'day').format('YYYY-MM-DD'), endDate };
    case '30days':
      return { startDate: now.subtract(30, 'day').format('YYYY-MM-DD'), endDate };
    case '90days':
      return { startDate: now.subtract(90, 'day').format('YYYY-MM-DD'), endDate };
    case '12months':
      return { startDate: now.subtract(12, 'month').format('YYYY-MM-DD'), endDate };
    default:
      return { startDate: now.subtract(30, 'day').format('YYYY-MM-DD'), endDate };
  }
}

export function getDateRangePresets(): Array<{ label: string; value: Period }> {
  return [
    { label: 'Today', value: 'today' },
    { label: 'Last 7 days', value: '7days' },
    { label: 'Last 30 days', value: '30days' },
    { label: 'Last 90 days', value: '90days' },
    { label: 'Last 12 months', value: '12months' },
  ];
}
