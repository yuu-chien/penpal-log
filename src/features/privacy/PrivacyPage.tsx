import { useTranslation } from 'react-i18next';

import { MarkdownDocument } from '@/components/MarkdownDocument';

import zhTW from './content/privacy.zh-TW.md?raw';

// Until another language is written, everyone reads the Chinese one
const contentByLanguage: Record<string, string> = { 'zh-TW': zhTW };

export function PrivacyPage() {
  const { i18n } = useTranslation();

  return (
    <MarkdownDocument content={contentByLanguage[i18n.language] ?? zhTW} />
  );
}
