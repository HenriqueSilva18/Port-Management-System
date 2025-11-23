import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { of, throwError } from 'rxjs';
import { DocksCreate } from 'app/features/docks/create/docks-create';
import { CreateDockUseCase } from '@app/application/use-cases/dock/create-dock.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { ValidationError } from '@app/domain/errors/validation.error';
import { ApiConfiguration } from 'app/api/api-configuration';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

describe('DocksCreate Component - Unit Tests', () => {
    let component: DocksCreate;
    let fixture: ComponentFixture<DocksCreate>;
    let mockCreateUseCase: jasmine.SpyObj<CreateDockUseCase>;
    let mockTranslationService: any;
    let mockRouter: jasmine.SpyObj<Router>;

    beforeEach(async () => {
        mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
            events: of()
        });
        mockRouter.createUrlTree.and.returnValue({} as any);
        mockRouter.serializeUrl.and.returnValue('');

        mockCreateUseCase = jasmine.createSpyObj('CreateDockUseCase', ['execute']);

        mockTranslationService = {
            translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
        };

        await TestBed.configureTestingModule({
            imports: [DocksCreate, ReactiveFormsModule, HttpClientTestingModule],
            providers: [
                FormBuilder,
                { provide: CreateDockUseCase, useValue: mockCreateUseCase },
                { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
                { provide: Router, useValue: mockRouter },
                { provide: ActivatedRoute, useValue: {} },
                { provide: ApiConfiguration, useValue: { rootUrl: 'http://localhost:5000' } }
            ]
        }).compileComponents();

        fixture = TestBed.createComponent(DocksCreate);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    describe('Component Initialization', () => {
        it('should create the component', () => {
            expect(component).toBeTruthy();
        });

        it('should initialize form with empty/default values', () => {
            expect(component.createForm.get('name')?.value).toBe('');
            expect(component.createForm.get('width')?.value).toBe(0);
            expect(component.createForm.get('height')?.value).toBe(0);
            expect(component.createForm.get('depth')?.value).toBe(0);
        });
    });

    describe('Form Validation', () => {
        it('should be invalid when form is empty', () => {
            expect(component.createForm.valid).toBeFalse();
        });

        it('should be valid when all required fields are correct', () => {
            component.createForm.patchValue({
                name: 'Dock 1',
                location: 'Port A',
                width: 100,
                height: 20,
                depth: 10,
                allowedVesselTypeNames: ['Type A']
            });
            expect(component.createForm.valid).toBeTrue();
        });

        it('should validate minimum values for dimensions', () => {
            component.createForm.get('width')?.setValue(0);
            expect(component.createForm.get('width')?.hasError('min')).toBeTrue();

            component.createForm.get('width')?.setValue(10);
            expect(component.createForm.get('width')?.hasError('min')).toBeFalse();
        });
    });

    describe('Form Submission', () => {
        beforeEach(() => {
            component.createForm.patchValue({
                name: 'Dock 1',
                location: 'Port A',
                width: 100,
                height: 20,
                depth: 10,
                allowedVesselTypeNames: ['Type A']
            });

            // Mock vessel types list
            component.vesselTypesList.set([
                new VesselType('1', 'Type A', 'Desc', 100, 10, 5, 5)
            ]);
        });

        it('should call use case with correct data on valid submission', () => {
            mockCreateUseCase.execute.and.returnValue(of({} as any));

            component.onSubmit();

            expect(mockCreateUseCase.execute).toHaveBeenCalledWith(jasmine.objectContaining({
                name: 'Dock 1',
                location: 'Port A'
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
                expect(component.errorMessage()).toContain('Name already exists');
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
