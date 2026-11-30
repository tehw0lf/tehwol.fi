import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatIconModule } from '@angular/material/icon';
import { MatListModule } from '@angular/material/list';
import { MatSidenavModule } from '@angular/material/sidenav';
import { provideRouter, Router } from '@angular/router';

import { SidenavService } from '../sidenav.service';
import { MobileComponent } from './mobile.component';

const mockSidenavService = {
  setSidenav: jest.fn(),
  toggle: jest.fn(),
  close: jest.fn()
};

describe('MobileComponent', () => {
  let component: MobileComponent;
  let fixture: ComponentFixture<MobileComponent>;
  let router: Router;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        MatIconModule,
        MatListModule,
        MatSidenavModule,
        MobileComponent
      ],
      providers: [
        provideRouter([
          { path: '', component: MobileComponent },
          { path: 'home', component: MobileComponent },
          { path: 'other', component: MobileComponent }
        ]),
        { provide: SidenavService, useValue: mockSidenavService }
      ]
    }).compileComponents();
  });

  beforeEach(() => {
    router = TestBed.inject(Router);
    router.initialNavigation();
    fixture = TestBed.createComponent(MobileComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ngAfterViewInit', () => {
    it('should call setSidenav with sidenav when sidenav exists', () => {
      const mockSidenav = { close: jest.fn() } as any;
      jest.clearAllMocks(); // Clear any previous calls
      component.sidenav = mockSidenav;

      component.ngAfterViewInit();

      expect(mockSidenavService.setSidenav).toHaveBeenCalledWith(mockSidenav);
    });

    it('should not call setSidenav when sidenav is undefined', () => {
      jest.clearAllMocks(); // Clear any previous calls
      component.sidenav = undefined;

      component.ngAfterViewInit();

      expect(mockSidenavService.setSidenav).not.toHaveBeenCalled();
    });
  });

  describe('ngOnDestroy', () => {
    it('should call unsubscribe$.next and unsubscribe$.complete', () => {
      const nextSpy = jest.spyOn(component['unsubscribe$'], 'next');
      const completeSpy = jest.spyOn(component['unsubscribe$'], 'complete');

      component.ngOnDestroy();

      expect(nextSpy).toHaveBeenCalled();
      expect(completeSpy).toHaveBeenCalled();
    });
  });

  describe('isActive', () => {
    it('should return true when router is active on root path', async () => {
      await router.navigate(['']);

      const result = component.isActive();

      expect(result).toBe(true);
    });

    it('should return true when router is active on /home path', async () => {
      await router.navigate(['/home']);

      const result = component.isActive();

      expect(result).toBe(true);
    });

    it('should return false when router is active on other path', async () => {
      await router.navigate(['/other']);

      const result = component.isActive();

      expect(result).toBe(false);
    });
  });

  it('should link to the legal pages in a new tab', () => {
    // The first list only: the test routes render the component again inside
    // its own router outlet.
    const links = Array.from<HTMLAnchorElement>(
      fixture.nativeElement
        .querySelector('mat-nav-list')
        .querySelectorAll('a[href^="https://legal.tehwolf.de/"]')
    ).map((link) => ({
      label: link.textContent?.trim(),
      href: link.getAttribute('href'),
      target: link.getAttribute('target'),
      rel: link.getAttribute('rel')
    }));

    expect(links).toEqual([
      {
        label: 'Impressum',
        href: 'https://legal.tehwolf.de/impressum',
        target: '_blank',
        rel: 'noopener noreferrer'
      },
      {
        label: 'Datenschutz',
        href: 'https://legal.tehwolf.de/datenschutz',
        target: '_blank',
        rel: 'noopener noreferrer'
      }
    ]);
  });

  it('should toggle the sidenav', () => {
    component.toggleSidenav();
    expect(mockSidenavService.toggle).toHaveBeenCalled();
  });

  it('should call sidenavService.close when closeSidenav is called', () => {
    component.closeSidenav();
    expect(mockSidenavService.close).toHaveBeenCalled();
  });

  it('should call themeService.light when switchToLight is called', () => {
    const themeServiceSpy = jest.spyOn(component.themeService, 'light');
    component.switchToLight();
    expect(themeServiceSpy).toHaveBeenCalled();
  });

  it('should call themeService.dark when switchToDark is called', () => {
    const themeServiceSpy = jest.spyOn(component.themeService, 'dark');
    component.switchToDark();
    expect(themeServiceSpy).toHaveBeenCalled();
  });
});
