import { useTranslation } from 'react-i18next';

import {
  FormControl,
  FormControlLabel,
  FormLabel,
  Radio,
  RadioGroup,
  Stack,
  Typography,
} from '@mui/material';

import {
  type Language,
  languageNames,
  setLanguage,
  supportedLanguages,
} from '@/i18n';

export function SettingsPage() {
  const { t, i18n } = useTranslation();

  return (
    <Stack spacing={3}>
      <Typography variant="h1">{t('settings.title')}</Typography>

      <FormControl>
        <FormLabel id="language-label">{t('settings.language')}</FormLabel>
        <RadioGroup
          aria-labelledby="language-label"
          value={i18n.resolvedLanguage}
          onChange={(event) => setLanguage(event.target.value as Language)}
        >
          {supportedLanguages.map((lng) => (
            <FormControlLabel
              key={lng}
              value={lng}
              control={<Radio />}
              label={languageNames[lng]}
              // Lets screen readers pronounce each name in its own language
              lang={lng}
            />
          ))}
        </RadioGroup>
      </FormControl>

      <Typography color="text.secondary">
        {t('settings.placeholder')}
      </Typography>
    </Stack>
  );
}
