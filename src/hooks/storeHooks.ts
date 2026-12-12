import { useDispatch, useSelector } from 'react-redux';

import type { AppDispatch, RootState } from '@/app/store';

// Use these instead of useDispatch / useSelector: they know the store's
// types, so `state.auth` and thunks like signIn() are typed
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
