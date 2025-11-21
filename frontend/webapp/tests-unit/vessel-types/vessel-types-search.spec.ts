import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { of, throwError } from 'rxjs';
import { VesselTypesSearch } from '../../../app/features/vessel-types/search/vessel-types-search';
import { ListVesselTypesUseCase } from '@app/application/use-cases/vessel/list-vessel-types.use-case';
import { TRANSLATION_SERVICE_TOKEN } from '@app/application/ports/translation.service.interface';
import { VesselType } from '@app/domain/models/vessel/vessel-type.entity';

describe('VesselTypesSearch Component - Unit Tests', () => {
  let component: VesselTypesSearch;
  let fixture: ComponentFixture<VesselTypesSearch>;
  let mockListUseCase: jasmine.SpyObj<ListVesselTypesUseCase>;
  let mockTranslationService: any;
  let mockRouter: jasmine.SpyObj<Router>;

  beforeEach(async () => {
    mockRouter = jasmine.createSpyObj('Router', ['navigate', 'createUrlTree', 'serializeUrl'], {
      events: of()
    });
    mockRouter.createUrlTree.and.returnValue({} as any);
    mockRouter.serializeUrl.and.returnValue('');

    mockListUseCase = jasmine.createSpyObj('ListVesselTypesUseCase', ['execute']);
    mockTranslationService = {
      translate: jasmine.createSpy('translate').and.callFake((key: string) => key)
    };

    await TestBed.configureTestingModule({
      imports: [VesselTypesSearch, ReactiveFormsModule],
      providers: [
        FormBuilder,
        { provide: ListVesselTypesUseCase, useValue: mockListUseCase },
        { provide: TRANSLATION_SERVICE_TOKEN, useValue: mockTranslationService },
        { provide: Router, useValue: mockRouter },
        { provide: ActivatedRoute, useValue: {} }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(VesselTypesSearch);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should initialize correctly', () => {
    expect(component).toBeTruthy();
    expect(component.results().length).toBe(0);
  });

  describe('Search Functionality', () => {
    it('should execute search with correct filters', () => {
      component.searchForm.patchValue({
        nameFilter: 'Ship',
        descriptionFilter: 'Test'
      });

      const mockResults: VesselType[] = [
        new VesselType('1', 'Ship 1', 'Desc 1', 100, 10, 10, 5)
      ];
      mockListUseCase.execute.and.returnValue(of(mockResults));

      component.onSearch();

      expect(mockListUseCase.execute).toHaveBeenCalledWith({
        nameFilter: 'Ship',
        descriptionFilter: 'Test'
      });
      expect(component.results()).toEqual(mockResults);
    });

    it('should handle search errors', (done) => {
      mockListUseCase.execute.and.returnValue(throwError(() => ({ message: 'Network Error' })));

      component.onSearch();

      setTimeout(() => {
        expect(component.errorMessage()).toBe('Network Error');
        expect(component.results().length).toBe(0);
        done();
      }, 100);
    });
  });

  describe('Clear Functionality', () => {
    it('should clear form and results', () => {
      component.searchForm.get('nameFilter')?.setValue('Test');
      component.errorMessage.set('Error');

      component.onClear();

      expect(component.searchForm.get('nameFilter')?.value).toBeNull();
      expect(component.results().length).toBe(0);
      expect(component.errorMessage()).toBeNull();
    });
  });
});
