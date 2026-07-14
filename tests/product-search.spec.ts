import { test, expect, Page } from '@playwright/test';

test.describe('Product Search Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/product-search.html');
  });

  // Helper to extract the list of visible product IDs in their current DOM order
  async function getVisibleProductIds(page: Page): Promise<number[]> {
    const cards = page.locator('[data-testid^="product-card-"]');
    const count = await cards.count();
    const ids: number[] = [];
    for (let i = 0; i < count; i++) {
      const card = cards.nth(i);
      if (await card.isVisible()) {
        const testId = await card.getAttribute('data-testid');
        const idMatch = testId?.match(/product-card-(\d+)/);
        if (idMatch) {
          ids.push(parseInt(idMatch[1], 10));
        }
      }
    }
    return ids;
  }

  /**
   * Scenario 1: All 12 products visible on load
   * Given: The user has navigated to the product search page
   * When: The page completes loading
   * Then: All 12 product cards are visible, and the counter displays the total count of 12
   */
  test('should display all 12 products on load', async ({ page }) => {
    const counter = page.getByTestId('counter');
    await expect(counter).toBeVisible();
    await expect(counter).toContainText('12');

    // Verify all 12 product cards are visible
    for (let id = 1; id <= 12; id++) {
      await expect(page.getByTestId(`product-card-${id}`)).toBeVisible();
    }

    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toHaveLength(12);
  });

  /**
   * Scenario 2: Search filters by name substring
   * Given: The user is on the product search page with all products visible
   * When: The user enters the substring "Sweater" in the search input
   * Then: Only the "Wool Crew Sweater" product card (ID 1) is visible, and the counter updates to 1
   */
  test('should filter products by name substring', async ({ page }) => {
    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('Sweater');

    // Wool Crew Sweater (ID 1) should be visible
    await expect(page.getByTestId('product-card-1')).toBeVisible();
    await expect(page.getByTestId('product-name-1')).toHaveText('Wool Crew Sweater');

    // Other cards should be hidden/absent
    await expect(page.getByTestId('product-card-2')).not.toBeVisible();

    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual([1]);

    const counter = page.getByTestId('counter');
    await expect(counter).toContainText('1');
  });

  /**
   * Scenario 3: Search is case insensitive
   * Given: The user is on the product search page with all products visible
   * When: The user enters "linen shirt" (lowercase) in the search input
   * Then: The "Linen Shirt" product card (ID 5) is successfully found and visible
   */
  test('should perform case-insensitive search', async ({ page }) => {
    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('linen shirt');

    await expect(page.getByTestId('product-card-5')).toBeVisible();
    await expect(page.getByTestId('product-name-5')).toHaveText('Linen Shirt');

    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual([5]);
  });

  /**
   * Scenario 4: No results shows empty state
   * Given: The user is on the product search page with all products visible
   * When: The user searches for a term that does not match any products ("InvalidProductXYZ")
   * Then: The empty state message is visible, product list is empty, and the counter is updated to 0
   */
  test('should show empty state when there are no search results', async ({ page }) => {
    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('InvalidProductXYZ');

    // Expect empty state container to be visible
    await expect(page.getByTestId('empty-state')).toBeVisible();

    // Verify all product cards are hidden
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toHaveLength(0);

    const counter = page.getByTestId('counter');
    await expect(counter).toContainText('0');
  });

  /**
   * Scenario 5: Clear button resets search
   * Given: The user has searched for "Sweater", filtering the results to 1 item
   * When: The user clicks the clear button
   * Then: The search input is cleared, and all 12 products become visible again
   */
  test('should reset search results when clear button is clicked', async ({ page }) => {
    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('Sweater');

    // Verify it is filtered
    await expect(page.getByTestId('product-card-1')).toBeVisible();
    await expect(page.getByTestId('product-card-2')).not.toBeVisible();

    const clearButton = page.getByTestId('clear-button');
    await clearButton.click();

    // Verify search input is cleared
    await expect(searchInput).toHaveValue('');

    // All products should be visible again
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toHaveLength(12);
  });

  /**
   * Scenario 6: Clear keeps sort selection
   * Given: The user is on the product search page and has selected a specific sort option
   * When: The user performs a search and subsequently clicks the clear button
   * Then: The search input resets, but the sort selection remains active with the chosen option
   */
  test('should maintain sort selection after clearing search', async ({ page }) => {
    const sortSelect = page.getByTestId('sort-select');
    await sortSelect.selectOption('price-asc');

    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('Sweater');

    const clearButton = page.getByTestId('clear-button');
    await clearButton.click();

    // Sort option should still be selected
    await expect(sortSelect).toHaveValue('price-asc');
  });

  /**
   * Scenario 7: Sort by name ascending
   * Given: The user is on the product search page
   * When: The user selects the "name-asc" sorting option in the dropdown
   * Then: The products are displayed in alphabetical order of their names (IDs: 8, 9, 2, 4, 10, 7, 11, 3, 5, 6, 1, 12)
   */
  test('should sort products by name in ascending order', async ({ page }) => {
    const sortSelect = page.getByTestId('sort-select');
    await sortSelect.selectOption('name-asc');

    const expectedIds = [8, 9, 2, 4, 10, 7, 11, 3, 5, 6, 1, 12];
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual(expectedIds);
  });

  /**
   * Scenario 8: Sort by name descending
   * Given: The user is on the product search page
   * When: The user selects the "name-desc" sorting option in the dropdown
   * Then: The products are displayed in reverse alphabetical order of their names (IDs: 12, 1, 6, 5, 3, 11, 7, 10, 4, 2, 9, 8)
   */
  test('should sort products by name in descending order', async ({ page }) => {
    const sortSelect = page.getByTestId('sort-select');
    await sortSelect.selectOption('name-desc');

    const expectedIds = [12, 1, 6, 5, 3, 11, 7, 10, 4, 2, 9, 8];
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual(expectedIds);
  });

  /**
   * Scenario 9: Sort by price ascending
   * Given: The user is on the product search page
   * When: The user selects the "price-asc" sorting option in the dropdown
   * Then: The products are ordered by price from lowest to highest (IDs: 7, 10, 11, 12, 8, 9, 4, 2, 6, 3, 5, 1)
   */
  test('should sort products by price in ascending order', async ({ page }) => {
    const sortSelect = page.getByTestId('sort-select');
    await sortSelect.selectOption('price-asc');

    const expectedIds = [7, 10, 11, 12, 8, 9, 4, 2, 6, 3, 5, 1];
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual(expectedIds);
  });

  /**
   * Scenario 10: Sort by price descending
   * Given: The user is on the product search page
   * When: The user selects the "price-desc" sorting option in the dropdown
   * Then: The products are ordered by price from highest to lowest (IDs: 1, 5, 3, 6, 2, 4, 9, 8, 12, 11, 10, 7)
   */
  test('should sort products by price in descending order', async ({ page }) => {
    const sortSelect = page.getByTestId('sort-select');
    await sortSelect.selectOption('price-desc');

    const expectedIds = [1, 5, 3, 6, 2, 4, 9, 8, 12, 11, 10, 7];
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual(expectedIds);
  });

  /**
   * Scenario 11: Sort works on filtered results
   * Given: The user is on the product search page and filters products using search term "Wool"
   * When: The user selects "price-asc" sorting option in the dropdown
   * Then: Only the filtered items ("Wool Socks" at $24, and "Wool Crew Sweater" at $89) are visible and ordered by price ascending
   */
  test('should apply sorting correctly to a filtered subset of products', async ({ page }) => {
    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('Wool');

    const sortSelect = page.getByTestId('sort-select');
    await sortSelect.selectOption('price-asc');

    // Wool Socks is $24 (ID 12), Wool Crew Sweater is $89 (ID 1)
    const expectedIds = [12, 1];
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual(expectedIds);
  });

  /**
   * Scenario 12: Counter updates when search filters
   * Given: The user is on the product search page with all 12 products visible
   * When: The user enters the search query "stationery"
   * Then: The list is filtered to the 3 stationery products, and the counter updates to show "3" products
   */
  test('should update product counter dynamically when search filter changes', async ({ page }) => {
    const counter = page.getByTestId('counter');
    await expect(counter).toContainText('12');

    const searchInput = page.getByTestId('search-input');
    await searchInput.fill('stationery');

    // Expect counter to update to 3
    await expect(counter).toContainText('3');

    // Expect exactly 3 items to be visible (IDs: 7, 8, 11)
    const visibleIds = await getVisibleProductIds(page);
    expect(visibleIds).toEqual([7, 8, 11]);
  });

  // ---------------------------------------------------------------------------
  // Negative Scenarios — things that should NOT happen
  // ---------------------------------------------------------------------------
  test.describe('Negative Scenarios', () => {

    /**
     * NS-01: Empty-state must NOT be visible on initial page load
     * Given: The page has just loaded with all 12 products shown
     * When:  No search query has been entered
     * Then:  The empty-state element is not visible
     */
    test('should not show empty state on initial page load', async ({ page }) => {
      await expect(page.getByTestId('empty-state')).not.toBeVisible();
    });

    /**
     * NS-02: Empty-state must NOT persist after clearing a no-match search
     * Given: The user entered "InvalidProductXYZ" and the empty state appeared
     * When:  The user clicks Clear
     * Then:  The empty state disappears and all 12 products are restored
     */
    test('should not keep empty state visible after clearing a no-match search', async ({ page }) => {
      await page.getByTestId('search-input').fill('InvalidProductXYZ');
      await expect(page.getByTestId('empty-state')).toBeVisible();

      await page.getByTestId('clear-button').click();

      await expect(page.getByTestId('empty-state')).not.toBeVisible();
      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toHaveLength(12);
      await expect(page.getByTestId('counter')).toContainText('12');
    });

    /**
     * NS-03: Clear must NOT reset the sort selection
     * Given: The user selected "price-desc" and then searched for "Wool"
     * When:  The user clicks Clear
     * Then:  The sort dropdown still reads "price-desc"
     */
    test('should not reset sort selection when clear button is clicked', async ({ page }) => {
      await page.getByTestId('sort-select').selectOption('price-desc');
      await page.getByTestId('search-input').fill('Wool');
      await page.getByTestId('clear-button').click();

      await expect(page.getByTestId('sort-select')).toHaveValue('price-desc');
    });

    /**
     * NS-04: Clear must NOT revert card order to default when a sort is active
     * Given: "price-asc" is selected and the user searched for "Wool"
     * When:  The user clicks Clear
     * Then:  All 12 cards appear in price-asc order — not default insertion order
     */
    test('should not revert card order to default when clearing search with an active sort', async ({ page }) => {
      await page.getByTestId('sort-select').selectOption('price-asc');
      await page.getByTestId('search-input').fill('Wool');
      await page.getByTestId('clear-button').click();

      // price-asc over all 12: 7($12),10($18),11($22),12($24),8($28),9($35),4($38),2($45),6($52),3($60),5($75),1($89)
      const expectedIds = [7, 10, 11, 12, 8, 9, 4, 2, 6, 3, 5, 1];
      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toEqual(expectedIds);
    });

    /**
     * NS-05: A no-match search must NOT leave any product cards visible
     * Given: The user searches for "InvalidProductXYZ"
     * When:  Filtering is applied
     * Then:  Zero product cards are visible — none leak through
     */
    test('should not show any product cards when the search query matches nothing', async ({ page }) => {
      await page.getByTestId('search-input').fill('InvalidProductXYZ');

      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toHaveLength(0);

      // Spot-check a sample of cards across all three categories
      await expect(page.getByTestId('product-card-1')).not.toBeVisible();
      await expect(page.getByTestId('product-card-7')).not.toBeVisible();
      await expect(page.getByTestId('product-card-12')).not.toBeVisible();
    });

    /**
     * NS-06: Clicking Clear on an already-empty input must NOT cause side-effects
     * Given: No search term has been entered (blank input)
     * When:  The user clicks Clear
     * Then:  All 12 products remain visible and the counter still reads 12
     */
    test('should not cause any side-effects when clear is clicked with an empty search', async ({ page }) => {
      await page.getByTestId('clear-button').click();

      await expect(page.getByTestId('search-input')).toHaveValue('');
      await expect(page.getByTestId('counter')).toContainText('12');
      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toHaveLength(12);
    });

    /**
     * NS-07: Searching by category must NOT show products from other categories
     * Given: The user searches for "apparel"
     * When:  Results are filtered
     * Then:  Only the 5 apparel products (IDs 1,3,5,9,12) are visible;
     *        home and stationery products (IDs 2,4,6,7,8,10,11) are hidden
     */
    test('should not show products from other categories when filtering by a specific category', async ({ page }) => {
      await page.getByTestId('search-input').fill('apparel');

      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toEqual([1, 3, 5, 9, 12]);

      for (const id of [2, 4, 6, 7, 8, 10, 11]) {
        await expect(page.getByTestId(`product-card-${id}`)).not.toBeVisible();
      }
    });

    /**
     * NS-08: Switching sort options must NOT leave artifacts from the previous sort
     * Given: The user selected "name-asc"
     * When:  The user then selects "price-desc"
     * Then:  The card order is purely price-desc — no stale name-asc ordering remains
     */
    test('should not retain previous sort order artifacts when switching sort options', async ({ page }) => {
      const sortSelect = page.getByTestId('sort-select');
      await sortSelect.selectOption('name-asc');
      await sortSelect.selectOption('price-desc');

      const expectedIds = [1, 5, 3, 6, 2, 4, 9, 8, 12, 11, 10, 7];
      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toEqual(expectedIds);
    });

    /**
     * NS-09: Product prices must NOT be rendered without a dollar-sign prefix
     * Given: The page has loaded with all products visible
     * When:  Price elements are read
     * Then:  Each contains "$" followed by the numeric price — never raw "89" alone
     */
    test('should not render product prices without a dollar-sign prefix', async ({ page }) => {
      await expect(page.getByTestId('product-price-7')).toContainText('$12');
      await expect(page.getByTestId('product-price-1')).toContainText('$89');
      await expect(page.getByTestId('product-price-8')).toContainText('$28');
    });

    /**
     * NS-10: Changing sort must NOT change the visible product count
     * Given: All 12 products are displayed (no active search)
     * When:  The user cycles through all four sort options
     * Then:  The counter always reads 12 — sort alone must never alter the count
     */
    test('should not change the product counter when only the sort option changes', async ({ page }) => {
      const counter = page.getByTestId('counter');
      const sortSelect = page.getByTestId('sort-select');

      for (const option of ['name-asc', 'name-desc', 'price-asc', 'price-desc']) {
        await sortSelect.selectOption(option);
        await expect(counter).toContainText('12');
      }
    });

    /**
     * NS-11: A whitespace-only query must NOT be treated as "no query" (showing all products)
     * Given: The user types only spaces into the search field
     * When:  Filtering is applied
     * Then:  0 products match; the counter shows 0 and the empty state is visible
     */
    test('should not treat a whitespace-only query as an empty search that shows all products', async ({ page }) => {
      await page.getByTestId('search-input').fill('   ');

      await expect(page.getByTestId('counter')).toContainText('0');
      await expect(page.getByTestId('empty-state')).toBeVisible();
      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toHaveLength(0);
    });

    /**
     * NS-12: The sort dropdown must NOT be missing any of the four required option values
     * Given: The page has loaded
     * When:  The sort dropdown is inspected
     * Then:  All four values — name-asc, name-desc, price-asc, price-desc — are present
     */
    test('should not be missing any of the four required sort options in the dropdown', async ({ page }) => {
      const sortSelect = page.getByTestId('sort-select');
      for (const value of ['name-asc', 'name-desc', 'price-asc', 'price-desc']) {
        await expect(sortSelect.locator(`option[value="${value}"]`)).toHaveCount(1);
      }
    });

    /**
     * NS-13: Search must NOT show products whose name/category does not contain the substring
     * Given: The user types "Iro" (appears only in "Cast Iron Skillet")
     * When:  Filtering is applied
     * Then:  Only product-card-2 is visible; all other 11 cards are hidden
     */
    test('should not show products whose name does not contain the search substring', async ({ page }) => {
      await page.getByTestId('search-input').fill('Iro');

      const visibleIds = await getVisibleProductIds(page);
      expect(visibleIds).toEqual([2]);

      for (const id of [1, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]) {
        await expect(page.getByTestId(`product-card-${id}`)).not.toBeVisible();
      }
    });

  });

});
