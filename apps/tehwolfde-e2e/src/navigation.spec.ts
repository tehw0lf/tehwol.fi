import { test, expect } from './fixtures';

test.describe('Application Navigation', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // The routed component is a lazy chunk that loads after the load event.
    // Navigating away before it is in place makes WebKit abort the import,
    // which the console error fixture reports.
    await expect(page.locator('tehw0lf-home')).toBeAttached();
  });

  test('should have working navigation menu', async ({ page }) => {
    // Wait for navigation to be fully rendered
    const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
    await expect(mainNav).toBeVisible();

    // Check if navigation component is attached
    await expect(page.locator('tehw0lf-nav')).toBeAttached();

    // Test specific navigation links in main navigation
    const homeLink = mainNav.locator('a[routerLink="/home"]');
    if ((await homeLink.count()) > 0) {
      await homeLink.click();
      // Not networkidle: the home page embeds a preview iframe per library and
      // per app, so third party origins keep the network busy past navigation.
      await expect(page).toHaveURL(/.*\/home/);
    }
  });

  test('should handle mobile navigation', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // tehw0lf-mobile is rendered at every width, so assert what the breakpoint
    // switches: the burger is shown and the desktop links are hidden.
    const openMenuButton = page.getByRole('button', {
      name: 'Open navigation menu'
    });
    await expect(openMenuButton).toBeVisible();
    await expect(
      page.locator('tehw0lf-desktop a[routerLink="/home"]')
    ).not.toBeVisible();

    await openMenuButton.click();

    // The sidenav must open
    await expect(page.locator('mat-sidenav')).toHaveClass(/mat-drawer-opened/);
  });

  test('should handle theme switching', async ({ page }) => {
    // Look for theme toggle buttons in main navigation
    const mainNav = page.getByRole('navigation', { name: 'Main navigation' });
    const lightButton = mainNav.locator('button#light');
    const darkButton = mainNav.locator('button#dark');

    // One of them should be visible - use count to avoid strict mode
    if ((await lightButton.count()) > 0 && (await lightButton.isVisible())) {
      await lightButton.click();
      await page.waitForTimeout(500);
      // After clicking light, dark button should be visible
      await expect(darkButton).toBeVisible();
    } else if (
      (await darkButton.count()) > 0 &&
      (await darkButton.isVisible())
    ) {
      await darkButton.click();
      await page.waitForTimeout(500);
      // After clicking dark, light button should be visible
      await expect(lightButton).toBeVisible();
    }
  });
});

test.describe('Application Navigation without home preload', () => {
  test('should navigate to all main routes', async ({ page }) => {
    // Mock GitHub API for specific user 'tehw0lf' - needs both own and forked repos
    await page.route(
      '**/api.github.com/users/tehw0lf/repos**',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              name: 'mock-repo-1',
              description: 'A mock repository for testing',
              html_url: 'https://github.com/tehw0lf/mock-repo-1',
              language: 'TypeScript',
              stargazers_count: 15,
              forks_count: 3,
              fork: false
            },
            {
              name: 'mock-repo-2',
              description: 'A forked repository',
              html_url: 'https://github.com/tehw0lf/mock-repo-2',
              language: 'JavaScript',
              stargazers_count: 8,
              forks_count: 1,
              fork: true
            }
          ])
        });
      }
    );

    // Test portfolio navigation
    await page.goto('/portfolio');
    await expect(page).toHaveURL(/.*\/portfolio/);
    await expect(page.locator('git-portfolio')).toBeVisible();

    // Test wordlist generator navigation
    await page.goto('/wordlist-generator');
    await expect(page).toHaveURL(/.*\/wordlist-generator/);
    await expect(page.locator('wordlist-generator')).toBeVisible();

    // Test contact form navigation
    await page.goto('/contact-form');
    await expect(page).toHaveURL(/.*\/contact-form/);
    await expect(page.locator('contact-form')).toBeVisible();

    // Test home navigation. /home comes last, so this test never leaves a home
    // page whose preview iframes may still be loading. Leaving it is the
    // sequence that came with console errors in the state test below (see #389
    // and #391).
    await page.goto('/home');
    await expect(page).toHaveURL(/.*\/home/);
    await expect(page.locator('tehw0lf-home')).toBeAttached();
  });

  test('should handle direct URL access', async ({ page }) => {
    // Mock GitHub API for specific user 'tehw0lf' - needs both own and forked repos
    await page.route(
      '**/api.github.com/users/tehw0lf/repos**',
      async (route) => {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify([
            {
              name: 'mock-repo-1',
              description: 'A mock repository for testing',
              html_url: 'https://github.com/tehw0lf/mock-repo-1',
              language: 'TypeScript',
              stargazers_count: 15,
              forks_count: 3,
              fork: false
            },
            {
              name: 'mock-repo-2',
              description: 'A forked repository',
              html_url: 'https://github.com/tehw0lf/mock-repo-2',
              language: 'JavaScript',
              stargazers_count: 8,
              forks_count: 1,
              fork: true
            }
          ])
        });
      }
    );

    // Test that deep links work properly
    const routes = [
      { path: '/portfolio', component: 'git-portfolio' },
      { path: '/wordlist-generator', component: 'wordlist-generator' },
      { path: '/contact-form', component: 'contact-form' }
    ];

    for (const route of routes) {
      await page.goto(route.path);
      await expect(page).toHaveURL(new RegExp(`.*${route.path}`));
      // Wait for component to be attached and give more time for loading
      await expect(page.locator(route.component)).toBeAttached();
      await expect(page.locator(route.component)).toBeVisible({
        timeout: 10000
      });
    }
  });

  test('should maintain state during navigation', async ({ page }) => {
    // Start away from home and load /home last, so this test never leaves the
    // home page. Console errors with no allow-list entry were seen when it did,
    // while the preview iframes (mounted once the browser is idle, or after
    // 3 s) may still have been loading. That the previews cause them is
    // inferred; the source of each error is not isolated (see #389).
    //
    // Navigate to different routes and verify each loads properly. Each
    // routed component is waited for, so the next navigation does not abort
    // its lazy chunk (WebKit reports that as an error). Not networkidle: the
    // home page's embed previews keep third party requests open (see above).
    const routes = [
      { path: '/portfolio', component: 'git-portfolio' },
      { path: '/wordlist-generator', component: 'wordlist-generator' },
      { path: '/contact-form', component: 'contact-form' },
      { path: '/home', component: 'tehw0lf-home' }
    ];

    for (const route of routes) {
      await page.goto(route.path);
      await expect(page.locator(route.component)).toBeAttached();

      // Verify the page loaded successfully by checking for actual visible content
      await expect(page.locator('body')).toBeVisible();
      await expect(page.locator('tehw0lf-nav')).toBeAttached();
      // Verify navigation is rendered by checking for mat-toolbar (always present in desktop nav)
      await expect(page.locator('mat-toolbar').first()).toBeVisible();
    }
  });
});
