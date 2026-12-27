import { useTranslation } from 'react-i18next';

import { MarkdownDocument } from '@/components/MarkdownDocument';
import type { Language } from '@/i18n';

import en from './content/about.en.md?raw';
import zhTW from './content/about.zh-TW.md?raw';

const contentByLanguage: Record<Language, string> = { 'zh-TW': zhTW, en };

export function AboutPage() {
  const { i18n } = useTranslation();

  return (
    <MarkdownDocument
      content={contentByLanguage[i18n.resolvedLanguage as Language]}
    />
  );
}
