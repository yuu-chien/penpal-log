import { Outlet, useOutletContext } from 'react-router';

import { DataGate } from '@/storage/DataGate';

import { AuthGate } from './AuthGate';

// The pages under it need the spreadsheet; About and Privacy stay outside
export function RequireSignIn() {
  // Passes the layout's context on, since an Outlet only sees its nearest parent's
  const context = useOutletContext();

  return (
    <AuthGate>
      <DataGate>
        <Outlet context={context} />
      </DataGate>
    </AuthGate>
  );
}
