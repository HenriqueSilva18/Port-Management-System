import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VesselTypesCreate } from '../../../app/features/vessel-types/create/vessel-types-create';
import { CreateVesselTypeUseCase } from '@app/application/use-cases/vessel/create-vessel-type.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ValidationError } from '@app/domain/errors/validation.error';

describe('VesselTypesCreate Component - Unit Tests', () => {
  let component: VesselTypesCreate;
  let fixture: ComponentFixture<VesselTypesCreate>;
  let mockCreateUseCase: jasmine.SpyObj<CreateVesselTypeUseCase>;
  let mockTranslationService: any;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
      events: of()
    });
    mockRouter.createUrlTree.and.returnValue({} as any);
    mockRouter.serializeUrl.and.returnValue('');

    mockCreateUseCase = jasmine.createSpyObj('CreateVesselTypeUseCase', ['execute']);

    mockTranslationService = {
      translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
    };

    await TestBed.configureTestingModule({
      imports: [VesselTypesCreate, ReactiveFormsModule],
      providers: [
        FormBuilder,
        { provide: CreateVesselTypeUseCase, useValue: mockCreateUseCase },
        { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypesCreate);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  describe('Component Initialization', () => {
    it('should create the component', () => {
      expect(component).toBeTruthy();
    });

    it('should initialize form with empty/default values', () => {
      expect(component.createForm.get('name')?.value).toBe('');
      expect(component.createForm.get('capacity')?.value).toBe(0);
    });
  });

  describe('Form Validation', () => {
    it('should be invalid when form is empty', () => {
      expect(component.createForm.valid).toBeFalse();
    });

    it('should be valid when all required fields are correct', () => {
      component.createForm.patchValue({
        name: 'Panamax',
        description: 'Standard Container Ship',
        capacity: 5000,
        maxBays: 20,
        maxRows: 10,
        maxTier: 5
      });
      expect(component.createForm.valid).toBeTrue();
    });

    it('should validate minimum values for dimensions', () => {
      component.createForm.get('capacity')?.setValue(0);
      expect(component.createForm.get('capacity')?.hasError('min')).toBeTrue();

      component.createForm.get('capacity')?.setValue(100);
      expect(component.createForm.get('capacity')?.hasError('min')).toBeFalse();
    });
  });

  describe('Form Submission', () => {
    beforeEach(() => {
      component.createForm.patchValue({
        name: 'Panamax',
        description: 'Standard Container Ship',
        capacity: 5000,
        maxBays: 20,
        maxRows: 10,
        maxTier: 5
      });
    });

    it('should call use case with correct data on valid submission', () => {
      mockCreateUseCase.execute.and.returnValue(of({} as any));

      component.onSubmit();

      expect(mockCreateUseCase.execute).toHaveBeenCalledWith(jasmine.objectContaining({
        name: 'Panamax',
        capacity: 5000
      }));
    });

    it('should show success message on successful submission', (done) => {
      mockCreateUseCase.execute.and.returnValue(of({} as any));

      component.onSubmit();

      setTimeout(() => {
        expect(component.successMessage()).toBeTruthy();
        expect(component.errorMessage()).toBeNull();
        expect(component.loading()).toBeFalse();
        done();
      }, 100);
    });

    it('should handle ValidationError and set specific field error', (done) => {
      const error = new ValidationError('Name already exists');
      mockCreateUseCase.execute.and.returnValue(throwError(() => error));

      component.onSubmit();

      setTimeout(() => {
        expect(component.errorMessage()).toContain('validation_error');
        expect(component.createForm.get('name')?.hasError('apiError')).toBeTrue();
        done();
      }, 100);
    });

    it('should handle generic errors', (done) => {
      const error = { error: 'Unexpected error' };
      mockCreateUseCase.execute.and.returnValue(throwError(() => error));

      component.onSubmit();

      setTimeout(() => {
        expect(component.errorMessage()).toBe('Unexpected error');
        done();
      }, 100);
    });
  });
});
