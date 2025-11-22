import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule, FormBuilder, Validators } from '@angular/forms';
import { Component, signal } from '@angular/core';
import { of, throwError, Observable } from 'rxjs';
import { finalize } from 'rxjs/operators';

/**
 * US3.1.4 - User Feedback and Error Handling
 * Unit tests for feedback pattern implementation
 */

// Mock component that implements the feedback pattern
@Component({
  selector: 'app-test-feedback',
  template: '',
  standalone: true,
  imports: [ReactiveFormsModule]
})
class TestFeedbackComponent {
  private fb = new FormBuilder();
  
  loading = signal(false);
  errorMessage = signal<string | null>(null);
  successMessage = signal<string | null>(null);
  
  testForm = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email]]
  });
  
  mockService = {
    execute: (data: any) => of({ success: true })
  };
  
  onSubmit(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    
    if (this.testForm.invalid) {
      this.errorMessage.set('Form is invalid');
      return;
    }
    
    this.loading.set(true);
    
    this.mockService.execute(this.testForm.value).pipe(
      finalize(() => this.loading.set(false))
    ).subscribe({
      next: () => {
        this.successMessage.set('Operation successful');
        this.testForm.reset();
      },
      error: (err) => {
        this.errorMessage.set(this.getApiErrorMessage(err, 'default_error'));
        this.successMessage.set(null);
      }
    });
  }
  
  private getApiErrorMessage(err: any, defaultKey: string): string {
    if (err.error?.Errors && Array.isArray(err.error.Errors)) {
      return err.error.Errors.join(', ');
    }
    if (err.error?.Message) {
      return err.error.Message;
    }
    if (err.error && typeof err.error === 'string') {
      return err.error;
    }
    return defaultKey;
  }
  
  onClear(): void {
    this.errorMessage.set(null);
    this.successMessage.set(null);
    this.testForm.reset();
  }
}

describe('US3.1.4 - User Feedback and Error Handling Pattern', () => {
  let component: TestFeedbackComponent;
  let fixture: ComponentFixture<TestFeedbackComponent>;
  
  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TestFeedbackComponent, ReactiveFormsModule]
    }).compileComponents();
    
    fixture = TestBed.createComponent(TestFeedbackComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });
  
  describe('AC1: Success Messages', () => {
    it('should display success message after successful operation', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      spyOn(component.mockService, 'execute').and.returnValue(of({ success: true }));
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.successMessage()).toBe('Operation successful');
        expect(component.errorMessage()).toBeNull();
        expect(component.loading()).toBeFalse();
        done();
      }, 100);
    });
    
    it('should clear form after successful submission', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      spyOn(component.mockService, 'execute').and.returnValue(of({ success: true }));
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.testForm.get('name')?.value).toBeNull();
        expect(component.testForm.get('email')?.value).toBeNull();
        done();
      }, 100);
    });
  });
  
  describe('AC2: Validation Errors Near Fields', () => {
    it('should mark required field as invalid when empty', () => {
      const nameControl = component.testForm.get('name');
      nameControl?.setValue('');
      nameControl?.markAsTouched();
      
      expect(nameControl?.hasError('required')).toBeTrue();
      expect(nameControl?.invalid).toBeTrue();
    });
    
    it('should mark field as invalid when exceeds maxLength', () => {
      const nameControl = component.testForm.get('name');
      const longString = 'a'.repeat(101);
      nameControl?.setValue(longString);
      
      expect(nameControl?.hasError('maxlength')).toBeTrue();
    });
    
    it('should mark email as invalid with wrong format', () => {
      const emailControl = component.testForm.get('email');
      emailControl?.setValue('invalid-email');
      
      expect(emailControl?.hasError('email')).toBeTrue();
    });
    
    it('should show form invalid error when submitting invalid form', () => {
      component.testForm.patchValue({
        name: '',
        email: ''
      });
      
      component.onSubmit();
      
      expect(component.errorMessage()).toBe('Form is invalid');
      expect(component.successMessage()).toBeNull();
    });
  });
  
  describe('AC3: Loading Indicators', () => {
    it('should set loading to true during async operation', () => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      const delayedObservable = new Observable<{ success: boolean }>(subscriber => {
        setTimeout(() => {
          subscriber.next({ success: true });
          subscriber.complete();
        }, 100);
      });
      
      spyOn(component.mockService, 'execute').and.returnValue(delayedObservable);
      
      expect(component.loading()).toBeFalse();
      
      component.onSubmit();
      
      expect(component.loading()).toBeTrue();
    });
    
    it('should set loading to false after operation completes', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      spyOn(component.mockService, 'execute').and.returnValue(of({ success: true }));
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.loading()).toBeFalse();
        done();
      }, 100);
    });
    
    it('should set loading to false even when operation fails', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      spyOn(component.mockService, 'execute').and.returnValue(
        throwError(() => ({ error: 'API Error' }))
      );
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.loading()).toBeFalse();
        done();
      }, 100);
    });
  });
  
  describe('AC4: API Error Handling', () => {
    it('should display error from Errors array', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      const apiError = {
        error: {
          Errors: ['Error 1', 'Error 2']
        }
      };
      
      spyOn(component.mockService, 'execute').and.returnValue(
        throwError(() => apiError)
      );
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.errorMessage()).toBe('Error 1, Error 2');
        expect(component.successMessage()).toBeNull();
        done();
      }, 100);
    });
    
    it('should display error from Message property', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      const apiError = {
        error: {
          Message: 'Custom error message'
        }
      };
      
      spyOn(component.mockService, 'execute').and.returnValue(
        throwError(() => apiError)
      );
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.errorMessage()).toBe('Custom error message');
        done();
      }, 100);
    });
    
    it('should display error from string error', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      const apiError = {
        error: 'Simple string error'
      };
      
      spyOn(component.mockService, 'execute').and.returnValue(
        throwError(() => apiError)
      );
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.errorMessage()).toBe('Simple string error');
        done();
      }, 100);
    });
    
    it('should display default error when no specific error found', (done) => {
      component.testForm.patchValue({
        name: 'Test User',
        email: 'test@example.com'
      });
      
      const apiError = {
        status: 500
      };
      
      spyOn(component.mockService, 'execute').and.returnValue(
        throwError(() => apiError)
      );
      
      component.onSubmit();
      
      setTimeout(() => {
        expect(component.errorMessage()).toBe('default_error');
        done();
      }, 100);
    });
  });
  
  describe('Clear Functionality', () => {
    it('should clear all messages and reset form', () => {
      component.errorMessage.set('Error');
      component.successMessage.set('Success');
      component.testForm.patchValue({
        name: 'Test',
        email: 'test@test.com'
      });
      
      component.onClear();
      
      expect(component.errorMessage()).toBeNull();
      expect(component.successMessage()).toBeNull();
      expect(component.testForm.get('name')?.value).toBeNull();
      expect(component.testForm.get('email')?.value).toBeNull();
    });
  });
});
