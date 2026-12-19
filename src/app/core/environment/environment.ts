import { isDevMode } from '@angular/core';

export const environment = {
  apiBaseUrl: isDevMode()
    ? 'http://localhost:5000/api/v1'
    : 'https://formatur-be.vercel.app/api/v1'
};
