import { useTranslation } from 'react-i18next';

import {
  Box,
  Chip,
  Divider,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  Stack,
  Typography,
} from '@mui/material';

import { Hourglass, MailOpen, MailSend } from 'lucide-react';

import { useAppSelector } from '@/hooks/storeHooks';
import { weekdayShort } from '@/lib/date';
import type { Letter } from '@/storage/models';

import { useLetterLabels } from '../hooks/useLetterLabels';
import { groupByDay, groupByMonth } from '../store/letterQueries';
import { selectUnrepliedLetterIds } from '../store/lettersSlice';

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
  // From every letter, not just the shown ones: a filter mustn't hide a later reply
  const unrepliedIds = useAppSelector(selectUnrepliedLetterIds);

  return groupByMonth(letters).map((group) => (
    <Box component="section" key={group.month} sx={{ mt: 3 }}>
      <Divider>
        <Chip component="h2" label={monthLabel(group.month)} />
      </Divider>

      {groupByDay(group.letters).map((day) => (
        <Stack
          key={day.date}
          direction="row"
          useFlexGap
          spacing={1.5}
          sx={{ mt: 1.5, alignItems: 'flex-start' }}
        >
          <Box
            // The list's name already gives the full date
            aria-hidden
            sx={{
              width: 44,
              py: 0.5,
              flexShrink: 0,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              bgcolor: 'primary.main',
              color: 'primary.contrastText',
            }}
          >
            <Typography sx={{ fontWeight: 'bold', lineHeight: 1.2 }}>
              {day.date.slice(8)}
            </Typography>
            <Typography sx={{ fontSize: '0.625rem', lineHeight: 1.2 }}>
              {weekdayShort(day.date)}
            </Typography>
          </Box>
          <List
            disablePadding
            aria-label={dayLabel(day.date)}
            sx={{ flex: 1, minWidth: 0 }}
          >
            {day.letters.map((letter) => (
              <ListItem key={letter.id} disablePadding>
                <ListItemButton
                  onClick={() => onOpen(letter.id)}
                  sx={{ px: 1, borderRadius: 1, alignItems: 'flex-start' }}
                >
                  <ListItemIcon>
                    {/* Without a name, Lucide hides the icon with aria-hidden */}
                    {letter.direction === 'received' ? (
                      <MailOpen
                        role="img"
                        aria-label={t('recordLetter.received')}
                      />
                    ) : (
                      <MailSend
                        role="img"
                        aria-label={t('recordLetter.sent')}
                      />
                    )}
                  </ListItemIcon>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{
                      width: '100%',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                    }}
                  >
                    {/* Lets long unbroken text, such as a URL, wrap instead of widening the row */}
                    <Box sx={{ minWidth: 0, overflowWrap: 'anywhere' }}>
                      <Typography sx={{ fontWeight: 'bold' }}>
                        {showPenpalName
                          ? penpalName(letter)
                          : typeLabel(letter.type)}
                      </Typography>
                      {letter.summary && (
                        <Typography
                          variant="body2"
                          sx={{ color: 'text.secondary' }}
                        >
                          {letter.summary}
                        </Typography>
                      )}
                    </Box>
                    <Stack
                      direction="row"
                      spacing={1}
                      sx={{ flexShrink: 0, alignItems: 'center' }}
                    >
                      {showPenpalName && (
                        <Typography>{typeLabel(letter.type)}</Typography>
                      )}
                      {unrepliedIds.has(letter.id) && (
                        <Box
                          component={Hourglass}
                          role="img"
                          aria-label={t('letters.unreplied')}
                          sx={{
                            width: 18,
                            height: 18,
                            color: 'text.secondary',
                          }}
                        />
                      )}
                    </Stack>
                  </Stack>
                </ListItemButton>
              </ListItem>
            ))}
          </List>
        </Stack>
      ))}
    </Box>
  ));
}
