import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { PortSceneComponent } from './port-scene';

describe('PortSceneComponent', () => {
	let component: PortSceneComponent;
	let fixture: ComponentFixture<PortSceneComponent>;

	beforeEach(async () => {
		await TestBed.configureTestingModule({
			imports: [PortSceneComponent],
			providers: [
				provideHttpClient(),
				provideHttpClientTesting()
			]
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
