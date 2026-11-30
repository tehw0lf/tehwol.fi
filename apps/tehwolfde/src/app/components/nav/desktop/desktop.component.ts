import { BreakpointObserver, LayoutModule } from '@angular/cdk/layout';
import { NgClass } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  OnDestroy,
  Signal
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { MatButtonModule } from '@angular/material/button';
import { MatIconModule } from '@angular/material/icon';
import { MatMenuModule } from '@angular/material/menu';
import { MatToolbarModule } from '@angular/material/toolbar';
import {
  isActive,
  Router,
  RouterLink,
  RouterLinkActive
} from '@angular/router';
import { Subject, takeUntil } from 'rxjs';

import { EMBEDDED_APPS } from '../../../embeds/apps';
import { LanguageSwitcherComponent } from '../../../i18n/language-switcher.component';
import { TranslatePipe } from '../../../i18n/translate.pipe';
import { TranslateService } from '../../../i18n/translate.service';
import { ThemeService } from '../../../services/theme.service';
import { SidenavService } from '../sidenav.service';

@Component({
  selector: 'tehw0lf-desktop',
  templateUrl: './desktop.component.html',
  styleUrls: ['./desktop.component.scss'],
  imports: [
    LayoutModule,
    MatToolbarModule,
    NgClass,
    MatButtonModule,
    MatIconModule,
    MatMenuModule,
    RouterLink,
    RouterLinkActive,
    TranslatePipe,
    LanguageSwitcherComponent
  ],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DesktopComponent implements OnDestroy {
  readonly apps = EMBEDDED_APPS;

  themeService = inject(ThemeService);
  translateService = inject(TranslateService);
  private router = inject(Router);
  private sidenavService = inject(SidenavService);
  private breakpointObserver = inject(BreakpointObserver);
  private unsubscribe$: Subject<void> = new Subject();

  // 1352px, not a round number: it is just above the width from which the
  // toolbar's content actually fits. Measured in the dark theme with the German
  // row, the wider one, as Chromium / Firefox: 924 / 926px for the five links,
  // 75px for the stacked legal links, 307 / 312px for the theme toggle, the
  // language switcher and the GitHub link, and 32px of toolbar padding, so
  // 1338 / 1345px in total. The English row needs 1247px in Chromium. The
  // legal links move side by side from a second, wider breakpoint in the
  // stylesheet.
  //
  // Below this the burger menu renders instead, which fits any width. The
  // link container keeps its min-width: 0 and overflow-x for the case a
  // future label outgrows even this, but that is a fallback, not the plan.
  private isLargeScreen = toSignal(
    this.breakpointObserver
      .observe(['(min-width: 1352px)'])
      .pipe(takeUntil(this.unsubscribe$)),
    { initialValue: { matches: false, breakpoints: {} } }
  );

  burgerStyle = computed(() =>
    this.isLargeScreen().matches ? 'display: none;' : ''
  );

  buttonStyle = computed(() =>
    this.isLargeScreen().matches ? '' : 'display: none;'
  );
  ngOnDestroy(): void {
    this.unsubscribe$.next();
    this.unsubscribe$.complete();
  }

  private isRootActive = isActive('/', this.router, {
    paths: 'exact',
    queryParams: 'exact',
    fragment: 'ignored',
    matrixParams: 'ignored'
  });
  private isHomeActive = isActive('/home', this.router, {
    paths: 'exact',
    queryParams: 'exact',
    fragment: 'ignored',
    matrixParams: 'ignored'
  });
  isActive: Signal<boolean> = computed(
    () => this.isRootActive() || this.isHomeActive()
  );

  toggleSidenav(): void {
    this.sidenavService.toggle();
  }

  switchToLight(): void {
    this.themeService.light();
  }

  switchToDark(): void {
    this.themeService.dark();
  }
}
