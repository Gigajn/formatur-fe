import { TestBed } from '@angular/core/testing';

import { ElectionStateService } from './election-state.service';

describe('ElectionStateService', () => {
  let service: ElectionStateService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ElectionStateService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
