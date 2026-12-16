import { useTranslation } from 'react-i18next';

import {
  Box,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Typography,
} from '@mui/material';

import { MailOpen, MailSend } from 'lucide-react';

import type { Letter } from '@/storage/models';

import { useLetterLabels } from '../hooks/useLetterLabels';
import { groupByMonth } from '../store/letterQueries';

type LetterListProps = {
  // Already sorted, newest first
  letters: Letter[];
  onOpen: (id: string) => void;
  showPenpalName?: boolean;
};

export function LetterList({
  letters,
  onOpen,
  showPenpalName = true,
}: LetterListProps) {
  const { t } = useTranslation();
  const { monthLabel, dayLabel, typeLabel, penpalName } = useLetterLabels();

  return groupByMonth(letters).map((group) => (
    <Box component="section" key={group.month} sx={{ mt: 3 }}>
      <Divider>
        <Chip component="h2" label={monthLabel(group.month)} />
      </Divider>
      <List disablePadding aria-label={monthLabel(group.month)}>
        {group.letters.map((letter) => (
          <ListItem key={letter.id} disablePadding>
            <ListItemButton
              onClick={() => onOpen(letter.id)}
              sx={{ px: 1, borderRadius: 1 }}
            >
              <ListItemIcon>
                {/* Without a name, Lucide hides the icon with aria-hidden */}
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
    </Box>
  ));
}
