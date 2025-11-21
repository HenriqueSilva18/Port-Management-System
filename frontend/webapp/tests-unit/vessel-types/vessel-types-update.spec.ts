import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VesselTypesUpdate } from '../../../app/features/vessel-types/update/vessel-types-update';
import { GetVesselTypeByNameUseCase } from '@app/application/use-cases/vessel/get-vessel-type-by-name.use-case';
import { UpdateVesselTypeUseCase } from '@app/application/use-cases/vessel/update-vessel-type.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';
import { NotFoundError } from '@app/domain/errors/not-found.error';

describe('VesselTypesUpdate Component - Unit Tests', () => {
  let component: VesselTypesUpdate;
  let fixture: ComponentFixture<VesselTypesUpdate>;
  let mockGetByNameUseCase: jasmine.SpyObj<GetVesselTypeByNameUseCase>;
  let mockUpdateUseCase: jasmine.SpyObj<UpdateVesselTypeUseCase>;
  let mockTranslationService: any;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
      events: of()
    });
    mockRouter.createUrlTree.and.returnValue({} as any);
    mockRouter.serializeUrl.and.returnValue('');

    mockGetByNameUseCase = jasmine.createSpyObj('GetVesselTypeByNameUseCase', ['execute']);
    mockUpdateUseCase = jasmine.createSpyObj('UpdateVesselTypeUseCase', ['execute']);
    mockTranslationService = {
      translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
    };

    await TestBed.configureTestingModule({
      imports: [VesselTypesUpdate, ReactiveFormsModule],
      providers: [
        FormBuilder,
        { provide: GetVesselTypeByNameUseCase, useValue: mockGetByNameUseCase },
        { provide: UpdateVesselTypeUseCase, useValue: mockUpdateUseCase },
        { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypesUpdate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('Fetching Data', () => {
    it('should fetch vessel type details successfully', (done) => {
      const mockVessel = new VesselType('1', 'TestShip', 'Description', 100, 10, 5, 5);
      mockGetByNameUseCase.execute.and.returnValue(of(mockVessel));

      component.updateForm.get('name')?.setValue('TestShip');
      component.onFetchData();

      setTimeout(() => {
        expect(component.vesselLoaded()).toBeTrue();
        expect(component.updateForm.get('capacity')?.value).toBe(100);
        expect(component.updateForm.get('name')?.disabled).toBeTrue();
        done();
      }, 100);
    });

    it('should handle not found error during fetch', (done) => {
      mockGetByNameUseCase.execute.and.returnValue(throwError(() => new NotFoundError('Vessel not found')));

      component.updateForm.get('name')?.setValue('Unknown');
      component.onFetchData();

      setTimeout(() => {
        expect(component.vesselLoaded()).toBeFalse();
        expect(component.errorMessage()).toContain('not_found_error');
        done();
      }, 100);
    });
  });

  describe('Updating Data', () => {
    beforeEach(() => {
      component.updateForm.patchValue({
        name: 'TestShip',
        description: 'New Desc',
        capacity: 200,
        maxBays: 20,
        maxRows: 10,
        maxTier: 5
      });
      component.vesselLoaded.set(true);
    });

    it('should submit update successfully', (done) => {
      const mockVesselResponse = new VesselType('1', 'TestShip', 'Description', 200, 20, 10, 5);
      mockUpdateUseCase.execute.and.returnValue(of(mockVesselResponse));

      component.onSubmit();

      setTimeout(() => {
        expect(mockUpdateUseCase.execute).toHaveBeenCalledWith(jasmine.objectContaining({
          name: 'TestShip',
          capacity: 200
        }));
        expect(component.successMessage()).toBeTruthy();
        expect(component.loadingUpdate()).toBeFalse();
        done();
      }, 100);
    });

    it('should handle errors during update', (done) => {
      const error = { error: 'Update failed' };
      mockUpdateUseCase.execute.and.returnValue(throwError(() => error));

      component.onSubmit();

      setTimeout(() => {
        expect(component.errorMessage()).toBe('Update failed');
        expect(component.successMessage()).toBeNull();
        done();
      }, 100);
    });
  });
});
