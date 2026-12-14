import { useTranslation } from 'react-i18next';

import { useAppSelector } from '@/hooks/storeHooks';
import { monthName } from '@/lib/date';
import { BUILT_IN_LETTER_TYPES, type Letter } from '@/storage/models';

// Built-in kinds are stored as codes and translated; kinds typed into the
// spreadsheet by hand are shown as they are
function isBuiltInType(
  type: string,
): type is (typeof BUILT_IN_LETTER_TYPES)[number] {
  return (BUILT_IN_LETTER_TYPES as readonly string[]).includes(type);
}

// How a letter's fields read on screen, in the current language. Shared by
// the letters list and the letter detail dialog.
export function useLetterLabels() {
  const { t, i18n } = useTranslation();
  const penpalsById = useAppSelector((state) => state.penpals.entities);

  // "2026 年 12 月" / "December 2026"
  const monthLabel = (month: string) => {
    const [year, monthNumber] = month.split('-').map(Number);
    return t('letters.month', {
      year,
      month: monthNumber,
      monthName: monthName(month, i18n.language, 'long'),
    });
  };

  // "12 月 13 日" / "Dec 13"
  const dayLabel = (date: string) => {
    const [, month, day] = date.split('-').map(Number);
    return t('letters.day', {
      month,
      day,
      monthName: monthName(date, i18n.language, 'short'),
    });
  };

  // "2026 年 12 月 13 日" / "Dec 13, 2026"
  const fullDateLabel = (date: string) => {
    const [year, month, day] = date.split('-').map(Number);
    return t('letters.fullDate', {
      year,
      month,
      day,
      monthName: monthName(date, i18n.language, 'short'),
    });
  };

  const typeLabel = (type: string) =>
    isBuiltInType(type) ? t(`letterTypes.${type}`) : type;

  // The sheet may point at a pen pal that was removed by hand
  const penpalName = (letter: Letter) =>
    penpalsById[letter.penpalId]?.name ?? t('letters.unknownPenpal');

  return { monthLabel, dayLabel, fullDateLabel, typeLabel, penpalName };
}
