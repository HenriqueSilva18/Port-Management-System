import { FormBuilder, FormGroup, Validators } from '@angular/forms';

describe('Representatives Form - Unit Tests', () => {
	let fb: FormBuilder;
	let representativeForm: FormGroup;

	beforeEach(() => {
		fb = new FormBuilder();
		representativeForm = fb.group({
			name: ['', [Validators.required, Validators.maxLength(100)]],
			citizenId: ['', [Validators.required]],
			nationality: ['', [Validators.required]],
			email: ['', [Validators.required, Validators.email]],
			phone: ['', [Validators.required]]
		});
	});

	describe('Form Structure', () => {
		it('should create representative form with all required fields', () => {
			expect(representativeForm.get('name')).toBeTruthy();
			expect(representativeForm.get('citizenId')).toBeTruthy();
			expect(representativeForm.get('nationality')).toBeTruthy();
			expect(representativeForm.get('email')).toBeTruthy();
			expect(representativeForm.get('phone')).toBeTruthy();
		});

		it('should initialize with empty values', () => {
			expect(representativeForm.get('name')?.value).toBe('');
			expect(representativeForm.get('email')?.value).toBe('');
		});
	});

	describe('Field Validation - Name', () => {
		it('should be invalid when name is empty', () => {
			const nameControl = representativeForm.get('name');
			expect(nameControl?.hasError('required')).toBeTrue();
			expect(nameControl?.valid).toBeFalse();
		});

		it('should be valid with a proper name', () => {
			const nameControl = representativeForm.get('name');
			nameControl?.setValue('John Doe');
			expect(nameControl?.valid).toBeTrue();
		});

		it('should be invalid when name exceeds 100 characters', () => {
			const nameControl = representativeForm.get('name');
			const longName = 'a'.repeat(101);
			nameControl?.setValue(longName);
			expect(nameControl?.hasError('maxlength')).toBeTrue();
		});

		it('should be valid with exactly 100 characters', () => {
			const nameControl = representativeForm.get('name');
			const maxName = 'a'.repeat(100);
			nameControl?.setValue(maxName);
			expect(nameControl?.hasError('maxlength')).toBeFalse();
		});
	});

	describe('Field Validation - Email', () => {
		it('should be invalid when email is empty', () => {
			const emailControl = representativeForm.get('email');
			expect(emailControl?.hasError('required')).toBeTrue();
		});

		it('should be invalid with incorrect email format', () => {
			const emailControl = representativeForm.get('email');
			const invalidEmails = [
				'notanemail',
				'@example.com',
				'user@'
			];

			invalidEmails.forEach(email => {
				emailControl?.setValue(email);
				expect(emailControl?.hasError('email')).toBeTrue();
			});
		});

		it('should be valid with correct email format', () => {
			const emailControl = representativeForm.get('email');
			const validEmails = [
				'user@example.com',
				'john.doe@company.co.uk',
				'test+tag@domain.com',
				'user123@test-domain.org'
			];

			validEmails.forEach(email => {
				emailControl?.setValue(email);
				expect(emailControl?.valid).toBeTrue();
			});
		});
	});

	describe('Field Validation - Citizen ID', () => {
		it('should be invalid when citizenId is empty', () => {
			const citizenIdControl = representativeForm.get('citizenId');
			expect(citizenIdControl?.hasError('required')).toBeTrue();
		});

		it('should be valid with any non-empty value', () => {
			const citizenIdControl = representativeForm.get('citizenId');
			citizenIdControl?.setValue('123456789');
			expect(citizenIdControl?.valid).toBeTrue();
		});
	});

	describe('Field Validation - Nationality', () => {
		it('should be invalid when nationality is empty', () => {
			const nationalityControl = representativeForm.get('nationality');
			expect(nationalityControl?.hasError('required')).toBeTrue();
		});

		it('should be valid with any nationality', () => {
			const nationalityControl = representativeForm.get('nationality');
			const nationalities = ['Portuguese', 'Spanish', 'French', 'German'];

			nationalities.forEach(nationality => {
				nationalityControl?.setValue(nationality);
				expect(nationalityControl?.valid).toBeTrue();
			});
		});
	});

	describe('Field Validation - Phone', () => {
		it('should be invalid when phone is empty', () => {
			const phoneControl = representativeForm.get('phone');
			expect(phoneControl?.hasError('required')).toBeTrue();
		});

		it('should be valid with any phone number format', () => {
			const phoneControl = representativeForm.get('phone');
			const phoneNumbers = [
				'123456789',
				'+351 912 345 678',
				'(123) 456-7890',
				'+1-555-123-4567'
			];

			phoneNumbers.forEach(phone => {
				phoneControl?.setValue(phone);
				expect(phoneControl?.valid).toBeTrue();
			});
		});
	});

	describe('Complete Form Validation', () => {
		it('should be invalid when any required field is missing', () => {
			representativeForm.patchValue({
				name: 'John Doe',
				citizenId: '123456',
				nationality: 'Portuguese',
				email: 'john@test.com'
				// phone is missing
			});

			expect(representativeForm.valid).toBeFalse();
		});

		it('should be valid when all fields are correctly filled', () => {
			representativeForm.patchValue({
				name: 'John Doe',
				citizenId: '123456789',
				nationality: 'Portuguese',
				email: 'john.doe@example.com',
				phone: '+351 912 345 678'
			});

			expect(representativeForm.valid).toBeTrue();
		});

		it('should track form dirty state', () => {
			expect(representativeForm.dirty).toBeFalse();

			representativeForm.get('name')?.setValue('John');
			representativeForm.get('name')?.markAsDirty();
			expect(representativeForm.dirty).toBeTrue();
		});

		it('should track form touched state', () => {
			expect(representativeForm.touched).toBeFalse();

			representativeForm.get('email')?.markAsTouched();
			expect(representativeForm.touched).toBeTrue();
		});
	});

	describe('Form Value Extraction', () => {
		it('should extract all form values correctly', () => {
			const testData = {
				name: 'Jane Smith',
				citizenId: '987654321',
				nationality: 'Spanish',
				email: 'jane.smith@example.com',
				phone: '+34 600 123 456'
			};

			representativeForm.patchValue(testData);
			const formValue = representativeForm.value;

			expect(formValue).toEqual(testData);
		});

		it('should handle partial form updates', () => {
			representativeForm.patchValue({
				name: 'John Doe',
				email: 'john@test.com'
			});

			expect(representativeForm.get('name')?.value).toBe('John Doe');
			expect(representativeForm.get('email')?.value).toBe('john@test.com');
			expect(representativeForm.get('citizenId')?.value).toBe('');
		});
	});

	describe('Form Reset', () => {
		it('should reset form to initial state', () => {
			representativeForm.patchValue({
				name: 'John Doe',
				citizenId: '123456',
				nationality: 'Portuguese',
				email: 'john@test.com',
				phone: '123456789'
			});

			representativeForm.reset();

			expect(representativeForm.get('name')?.value).toBeNull();
			expect(representativeForm.pristine).toBeTrue();
			expect(representativeForm.untouched).toBeTrue();
		});

		it('should reset to specific values', () => {
			const defaultValues = {
				name: '',
				citizenId: '',
				nationality: '',
				email: '',
				phone: ''
			};

			representativeForm.reset(defaultValues);

			expect(representativeForm.get('name')?.value).toBe('');
			expect(representativeForm.get('email')?.value).toBe('');
		});
	});
});
