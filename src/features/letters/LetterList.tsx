import { useTranslation } from 'react-i18next';

import {
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

import { MailOpen, MailSend } from 'lucide-react';

import type { Letter } from '@/storage/models';

import { groupByMonth } from './letterQueries';
import { useLetterLabels } from './useLetterLabels';

type LetterListProps = {
  // Already sorted, newest first
  letters: Letter[];
  // Called with the letter's id when it is tapped
  onOpen: (id: string) => void;
  // Leave the name out where every letter is with the same pen pal
  showPenpalName?: boolean;
};

// Letters grouped by month, one tap target per letter.
// Shared by the letters page and a pen pal's page.
export function LetterList({
  letters,
  onOpen,
  showPenpalName = true,
}: LetterListProps) {
  const { t } = useTranslation();
  const { monthLabel, dayLabel, typeLabel, penpalName } = useLetterLabels();

  return groupByMonth(letters).map((group) => (
    <section key={group.month}>
      <Typography variant="subtitle2" component="h2" color="text.secondary">
        {monthLabel(group.month)}
      </Typography>
      <List disablePadding aria-label={monthLabel(group.month)}>
        {group.letters.map((letter) => (
          // The <li> holds a button, so each letter is one tap target
          // that keyboards can reach too
          <ListItem key={letter.id} disablePadding>
            <ListItemButton
              onClick={() => onOpen(letter.id)}
              sx={{ px: 1, borderRadius: 1 }}
            >
              <ListItemIcon>
                {/* role and aria-label name the icon for screen readers;
                    without them Lucide hides it with aria-hidden */}
                {letter.direction === 'received' ? (
                  <MailOpen
                    role="img"
                    aria-label={t('recordLetter.received')}
                  />
                ) : (
                  <MailSend role="img" aria-label={t('recordLetter.sent')} />
                )}
              </ListItemIcon>
              <ListItemText
                primary={
                  showPenpalName
                    ? `${penpalName(letter)} · ${typeLabel(letter.type)}`
                    : typeLabel(letter.type)
                }
                secondary={letter.summary || undefined}
              />
              <Typography
                variant="body2"
                color="text.secondary"
                sx={{ flexShrink: 0, ml: 2 }}
              >
                {dayLabel(letter.date)}
              </Typography>
            </ListItemButton>
          </ListItem>
        ))}
      </List>
    </section>
  ));
}
