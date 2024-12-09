import { TestBed } from '@angular/core/testing';

import { ElectionValidationService } from './election-validation.service';

describe('ElectionValidationService', () => {
  let service: ElectionValidationService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ElectionValidationService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
