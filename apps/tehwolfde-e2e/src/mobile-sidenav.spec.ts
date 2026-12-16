import { expect, test } from './fixtures';

test.describe('Mobile Sidenav Behavior', () => {
  test.beforeEach(async ({ page }) => {
    // Set mobile viewport to trigger mobile navigation
    await page.setViewportSize({ width: 375, height: 667 });
    await page.goto('/');
    // The routed component is a lazy chunk that loads after the load event;
    // navigating away before it is in place makes WebKit abort the import.
    await expect(page.locator('tehw0lf-home')).toBeAttached();
  });

  test('should show mobile sidenav component on small screens', async ({
    page
  }) => {
    // tehw0lf-mobile is rendered at every width, so it proves nothing here.
    // What depends on the width is the burger button, shown only below the
    // desktop breakpoint, and the desktop links, which are hidden there.
    await expect(page.locator('tehw0lf-desktop button#menu')).toBeVisible();
    await expect(
      page.locator('tehw0lf-desktop a[routerLink="/home"]')
    ).not.toBeVisible();

    // Verify sidenav container exists
    const sidenavContainer = page.locator('mat-sidenav-container');
    await expect(sidenavContainer).toBeVisible();

    // Verify sidenav is initially closed
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
  });

  test('should open sidenav when menu button is clicked', async ({ page }) => {
    // Find and click the menu button within desktop toolbar to open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await expect(menuButton).toBeVisible();
    await menuButton.click();

    // Verify sidenav opens
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Verify navigation links are visible in sidenav
    const homeLink = sidenav.locator('a[routerLink="/home"]');
    await expect(homeLink).toBeVisible();

    const portfolioLink = sidenav.locator('a[routerLink="/portfolio"]');
    await expect(portfolioLink).toBeVisible();

    const wordlistLink = sidenav.locator('a[routerLink="/wordlist-generator"]');
    await expect(wordlistLink).toBeVisible();

    const contactLink = sidenav.locator('a[routerLink="/contact-form"]');
    await expect(contactLink).toBeVisible();
  });

  test('should close sidenav when clicking navigation links', async ({
    page
  }) => {
    // Mock GitHub API for portfolio page
    await page.route(
      '**/api.github.com/users/tehw0lf/repos**',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([])
        });
      }
    );

    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click on Portfolio link in sidenav
    const portfolioLink = sidenav.locator('a[routerLink="/portfolio"]');
    await portfolioLink.click();

    // Verify sidenav closes and navigation occurs
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
    await expect(page).toHaveURL(/.*\/portfolio/);
  });

  test('should close sidenav when clicking outside (focus loss)', async ({
    page
  }) => {
    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click on the main content area outside sidenav
    const mainContent = page.locator('mat-sidenav-content');
    await mainContent.click({ position: { x: 350, y: 555 } });

    // Verify sidenav closes
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
  });

  test('should close sidenav when clicking Home link', async ({ page }) => {
    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click on Home link in sidenav
    const homeLink = sidenav.locator('a[routerLink="/home"]');
    await homeLink.click();

    // Verify sidenav closes and navigation occurs
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
    await expect(page).toHaveURL(/.*\/home/);
  });

  test('should close sidenav when clicking Wordlist Generator link', async ({
    page
  }) => {
    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click on Wordlist Generator link in sidenav
    const wordlistLink = sidenav.locator('a[routerLink="/wordlist-generator"]');
    await wordlistLink.click();

    // Verify sidenav closes and navigation occurs
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
    await expect(page).toHaveURL(/.*\/wordlist-generator/);
  });

  test('should close sidenav when clicking Contact Form link', async ({
    page
  }) => {
    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click on Contact Form link in sidenav
    const contactLink = sidenav.locator('a[routerLink="/contact-form"]');
    await contactLink.click();

    // Verify sidenav closes and navigation occurs
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
    await expect(page).toHaveURL(/.*\/contact-form/);
  });

  test('should handle GitHub external link without closing sidenav prematurely', async ({
    page
  }) => {
    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click on GitHub external link in sidenav - this should close sidenav and open new tab
    const githubLink = sidenav.locator('a[href="https://github.com/tehw0lf"]');
    await expect(githubLink).toBeVisible();

    // Since this is an external link, it will close sidenav
    await githubLink.click();

    // Verify sidenav closes
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
  });

  test('should toggle sidenav when clicking menu button multiple times', async ({
    page
  }) => {
    const menuButtonToolbar = page.locator('tehw0lf-desktop button#menu');
    const sidenav = page.locator('mat-sidenav');

    // Initially closed
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);

    // Click to open
    await menuButtonToolbar.click();
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click menu button inside sidenav to close
    const menuButtonSidenav = sidenav.locator('button#menu');
    await menuButtonSidenav.click();
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);

    // Click to open again
    await menuButtonToolbar.click();
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);
  });

  test('should maintain theme switching functionality in mobile sidenav', async ({
    page
  }) => {
    // Open sidenav
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await menuButton.click();

    // Verify sidenav is open
    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Look for theme toggle buttons within the sidenav
    const lightButton = sidenav.locator('button#light');
    const darkButton = sidenav.locator('button#dark');

    // One of them should be visible
    if ((await lightButton.count()) > 0 && (await lightButton.isVisible())) {
      await lightButton.click();
      await page.waitForTimeout(500);
      // After switching to light theme, dark button should be visible
      await expect(darkButton).toBeVisible();
      // Sidenav should still be open after theme change
      await expect(sidenav).toHaveClass(/mat-drawer-opened/);
    } else if (
      (await darkButton.count()) > 0 &&
      (await darkButton.isVisible())
    ) {
      await darkButton.click();
      await page.waitForTimeout(500);
      // After switching to dark theme, light button should be visible
      await expect(lightButton).toBeVisible();
      // Sidenav should still be open after theme change
      await expect(sidenav).toHaveClass(/mat-drawer-opened/);
    }
  });

  test('should handle rapid clicks on menu button gracefully', async ({
    page
  }) => {
    const menuButtonToolbar = page.locator('tehw0lf-desktop button#menu');
    const sidenav = page.locator('mat-sidenav');

    // Click to open
    await menuButtonToolbar.click();
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Click sidenav button to close
    const menuButtonSidenav = sidenav.locator('button#menu');
    await menuButtonSidenav.click();
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);

    // Open again
    await menuButtonToolbar.click();
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);

    // Close again
    await menuButtonSidenav.click();
    await expect(sidenav).not.toHaveClass(/mat-drawer-opened/);
  });
});

// These tests load a new document, so they must not start on a home page whose
// preview iframes may still be loading: leaving it is the sequence that came
// with console errors in navigation.spec.ts (see #389 and #391). The link
// between those errors and the previews is inferred, not shown.
test.describe('Mobile Sidenav Behavior without home preload', () => {
  test('should not show mobile sidenav on desktop screens', async ({
    page
  }) => {
    // 1352px, the width the desktop toolbar appears from: from here all links
    // fit beside the controls in either locale.
    // A narrower one here would assert the toolbar at a width that now
    // correctly renders the burger instead.
    await page.setViewportSize({ width: 1352, height: 800 });
    await page.goto('/');

    // Desktop component toolbar should be visible
    const desktopNav = page.locator('tehw0lf-desktop');
    await expect(desktopNav).toBeVisible();

    // Burger menu button should be hidden on desktop
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await expect(menuButton).not.toBeVisible();

    // Desktop navigation links should be visible
    const homeLink = page.locator('tehw0lf-desktop a[routerLink="/home"]');
    await expect(homeLink).toBeVisible();
  });

  test('should maintain navigation state after page reload', async ({
    page
  }) => {
    // This describe has no beforeEach, so the mobile viewport is set here
    await page.setViewportSize({ width: 375, height: 667 });

    // Navigate to a specific page
    await page.goto('/portfolio');
    await expect(page.locator('git-portfolio')).toBeAttached();

    // Mock GitHub API
    await page.route(
      '**/api.github.com/users/tehw0lf/repos**',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([])
        });
      }
    );

    // Reload the page
    await page.reload();

    // Verify we're still on the correct page
    await expect(page).toHaveURL(/.*\/portfolio/);

    // Verify mobile nav is still functional: the burger is shown only on
    // small screens
    const menuButton = page.locator('tehw0lf-desktop button#menu');
    await expect(menuButton).toBeVisible();

    // Verify menu button still works
    await menuButton.click();

    const sidenav = page.locator('mat-sidenav');
    await expect(sidenav).toHaveClass(/mat-drawer-opened/);
  });
});
