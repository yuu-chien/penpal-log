import { useEffect } from 'react';
import { Trans, useTranslation } from 'react-i18next';
import { Link as RouterLink } from 'react-router';

import {
  Alert,
  Box,
  Button,
  Grid,
  Link,
  List,
  ListItem,
  ListItemIcon,
  ListItemText,
  Stack,
  Typography,
} from '@mui/material';

import {
  ArrowRight,
  Bird,
  Database,
  MailPlus,
  UsersCollaboration,
} from 'lucide-react';

import lettersUrl from '@/assets/letters-with-ribbon.svg';
import { useAppDispatch, useAppSelector } from '@/hooks/storeHooks';

import { selectAuthError, selectAuthStatus, signIn } from './authSlice';
import { loadGis } from './googleAuth';

const features = [
  { key: 'record', Icon: MailPlus },
  { key: 'unreplied', Icon: Bird },
  { key: 'penpals', Icon: UsersCollaboration },
  { key: 'database', Icon: Database },
] as const;

export function SignInPage() {
  const { t } = useTranslation();
  const status = useAppSelector(selectAuthStatus);
  const error = useAppSelector(selectAuthError);
  const dispatch = useAppDispatch();

  // Ready before the click; if it fails, clicking the button shows the error
  useEffect(() => {
    loadGis().catch(() => {});
  }, []);

  return (
    <Grid
      container
      spacing={3}
      sx={{ alignItems: 'center', maxWidth: 960, mx: 'auto' }}
    >
      <Grid size={{ xs: 12, md: 6 }} sx={{ order: { md: 2 } }}>
        <Box
          component="img"
          src={lettersUrl}
          alt=""
          sx={{
            display: 'block',
            width: '100%',
            maxWidth: { xs: 280, md: 420 },
            mx: 'auto',
          }}
        />
      </Grid>
      <Grid size={{ xs: 12, md: 6 }}>
        <Stack spacing={3} sx={{ textAlign: { xs: 'center', md: 'left' } }}>
          <Box>
            <Typography variant="h6" component="p" color="primary">
              PenpalLog
            </Typography>
            <Typography variant="h5" component="h1">
              {t('signIn.title')}
            </Typography>
          </Box>
          <List
            disablePadding
            // A flex child centres by alignSelf; Stack spacing would wipe mx: 'auto'
            sx={{ alignSelf: { xs: 'center', md: 'flex-start' } }}
          >
            {features.map(({ key, Icon }) => (
              <ListItem key={key} disableGutters>
                <ListItemIcon sx={{ minWidth: 36, color: 'primary.main' }}>
                  <Icon size={20} />
                </ListItemIcon>
                <ListItemText primary={t(`signIn.features.${key}`)} />
              </ListItem>
            ))}
          </List>
          {error && (
            <Alert severity="error" sx={{ textAlign: 'left' }}>
              {t(`signIn.errors.${error}`)}
            </Alert>
          )}
          <Stack
            direction="row"
            spacing={3}
            sx={{ justifyContent: { xs: 'center', md: 'flex-start' } }}
          >
            <Box>
              <Button
                startIcon={<ArrowRight />}
                loading={status === 'signingIn'}
                // Dispatch straight away: the popup may only open inside the click
                onClick={() => dispatch(signIn())}
              >
                {t('signIn.button')}
              </Button>
              <Typography variant="body2" color="text.secondary">
                <Trans
                  i18nKey="signIn.consent"
                  components={{
                    aboutLink: <Link component={RouterLink} to="/about" />,
                    privacyLink: <Link component={RouterLink} to="/privacy" />,
                  }}
                />
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Grid>
    </Grid>
  );
}
