import { config } from 'zod';

// Configure validation before the application creates schemas under CSP.
config({ jitless: true });
