// src/app/services/election-validator.service.ts

import { Injectable } from '@angular/core';
import { AbstractControl, ValidationErrors, ValidatorFn } from '@angular/forms';

@Injectable({
  providedIn: 'root'
})
export class ElectionValidatorService {

  // Validates date range
  dateRangeValidator(): ValidatorFn {
    return (group: AbstractControl): ValidationErrors | null => {
      const start = group.get('startDate')?.value;
      const end = group.get('endDate')?.value;

      if (start && end) {
        const startDate = new Date(start);
        const endDate = new Date(end);
        const now = new Date();

        if (startDate < now) {
          return { startDatePast: true };
        }

        if (endDate <= startDate) {
          return { invalidDateRange: true };
        }
      }

      return null;
    };
  }

  // Validates identity number format
  identityNumberValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      // Customize this regex based on your identity number format
      const valid = /^\d{16}$/.test(value);
      return valid ? null : { invalidIdentityNumber: true };
    };
  }

  // Validates required votes against voter count
  requiredVotesValidator(voterCount: number): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      if (value > voterCount) {
        return { requiredVotesExceedVoters: true };
      }
      return null;
    };
  }

  // Validates unique candidate names
  uniqueCandidateValidator(): ValidatorFn {
    return (array: AbstractControl): ValidationErrors | null => {
      const candidates = array.value;
      const names = candidates.map((c: any) => c.name.toLowerCase());
      const uniqueNames = new Set(names);

      return names.length !== uniqueNames.size ? { duplicateCandidates: true } : null;
    };
  }

  // Validates access code format
  accessCodeValidator(): ValidatorFn {
    return (control: AbstractControl): ValidationErrors | null => {
      const value = control.value;
      if (!value) return null;

      const valid = /^[A-Z0-9]{6,8}$/.test(value);
      return valid ? null : { invalidAccessCode: true };
    };
  }
}
