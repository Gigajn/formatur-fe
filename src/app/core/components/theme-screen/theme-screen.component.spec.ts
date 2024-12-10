import { ComponentFixture, TestBed } from '@angular/core/testing';

import { ThemeScreenComponent } from './theme-screen.component';

describe('ThemeScreenComponent', () => {
  let component: ThemeScreenComponent;
  let fixture: ComponentFixture<ThemeScreenComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [ThemeScreenComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(ThemeScreenComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
