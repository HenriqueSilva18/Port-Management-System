import { ComponentFixture, TestBed } from '@angular/core/testing';

import { PortSceneComponent } from './port-scene';

describe('PortSceneComponent', () => {
  let component: PortSceneComponent;
  let fixture: ComponentFixture<PortSceneComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [PortSceneComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(PortSceneComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
