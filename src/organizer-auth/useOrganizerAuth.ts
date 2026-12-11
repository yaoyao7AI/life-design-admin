import { useContext } from 'react';
import { OrganizerAuthContext } from './OrganizerAuthContext';

export function useOrganizerAuth() {
  const ctx = useContext(OrganizerAuthContext);
  if (!ctx) {
    throw new Error('useOrganizerAuth must be used within OrganizerAuthProvider');
  }
  return ctx;
}
