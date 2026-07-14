import { test, expect } from '@playwright/test';

test.describe('Todo App', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the todo application. Base URL is http://localhost:8080 as configured.
    await page.goto('/todo-app.html');
  });

  test.describe('Verify page loads properly', () => {
    test('should load page with proper titles, empty state, and disabled add button', async ({ page }) => {
      await expect(page).toHaveTitle('To-do · Feature A');
      await expect(page.locator('h1')).toHaveText('To-do.');

      // Empty state visible
      await expect(page.getByTestId('empty-state')).toBeVisible();
      await expect(page.getByTestId('empty-state')).toHaveText('No todos yet. Add one above.');

      // Input is visible and empty
      const input = page.getByTestId('todo-input');
      await expect(input).toBeVisible();
      await expect(input).toHaveValue('');

      // Add button is visible and disabled
      const addButton = page.getByTestId('add-button');
      await expect(addButton).toBeVisible();
      await expect(addButton).toBeDisabled();

      // Filters and footer are hidden initially
      await expect(page.getByTestId('filters')).not.toBeVisible();
      await expect(page.getByTestId('footer')).not.toBeVisible();
    });
  });

  test.describe('Positive Scenarios', () => {
    test('should add a new todo using the Add button', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      const addButton = page.getByTestId('add-button');

      await input.fill('Buy groceries');
      await expect(addButton).toBeEnabled();
      await addButton.click();

      // Verify todo is added
      await expect(input).toHaveValue('');
      await expect(page.getByTestId('empty-state')).not.toBeVisible();

      const todoItem = page.getByTestId('todo-1');
      await expect(todoItem).toBeVisible();
      await expect(todoItem.getByTestId('text-1')).toHaveText('Buy groceries');
      await expect(todoItem).not.toHaveClass(/completed/);

      // Verify footer and counter
      await expect(page.getByTestId('counter')).toHaveText('1 item left');
      await expect(page.getByTestId('footer')).toContainText('1 total');
    });

    test('should add a new todo using the Enter key', async ({ page }) => {
      const input = page.getByTestId('todo-input');

      await input.fill('Read a book');
      await input.press('Enter');

      await expect(input).toHaveValue('');
      const todoItem = page.getByTestId('todo-1');
      await expect(todoItem).toBeVisible();
      await expect(todoItem.getByTestId('text-1')).toHaveText('Read a book');
    });

    test('should toggle todo completion status', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Exercise');
      await input.press('Enter');

      const todoItem = page.getByTestId('todo-1');
      const checkbox = page.getByTestId('toggle-1');

      // Initially not completed
      await expect(todoItem).not.toHaveClass(/completed/);
      await expect(todoItem).toHaveAttribute('data-completed', 'false');
      await expect(checkbox).not.toHaveClass(/checked/);
      await expect(checkbox).toHaveAttribute('aria-checked', 'false');
      await expect(page.getByTestId('counter')).toHaveText('1 item left');

      // Toggle to completed
      await checkbox.click();
      await expect(todoItem).toHaveClass(/completed/);
      await expect(todoItem).toHaveAttribute('data-completed', 'true');
      await expect(checkbox).toHaveClass(/checked/);
      await expect(checkbox).toHaveAttribute('aria-checked', 'true');
      await expect(page.getByTestId('counter')).toHaveText('0 items left');

      // Toggle back to active
      await checkbox.click();
      await expect(todoItem).not.toHaveClass(/completed/);
      await expect(checkbox).not.toHaveClass(/checked/);
      await expect(page.getByTestId('counter')).toHaveText('1 item left');
    });

    test('should filter todos correctly (All, Active, Completed)', async ({ page }) => {
      const input = page.getByTestId('todo-input');

      // Add two todos
      await input.fill('Todo 1');
      await input.press('Enter');
      await input.fill('Todo 2');
      await input.press('Enter');

      // Complete Todo 1
      await page.getByTestId('toggle-1').click();

      const filterAll = page.getByTestId('filter-all');
      const filterActive = page.getByTestId('filter-active');
      const filterCompleted = page.getByTestId('filter-completed');

      // "All" filter active by default
      await expect(filterAll).toHaveClass(/active/);
      await expect(page.getByTestId('todo-1')).toBeVisible();
      await expect(page.getByTestId('todo-2')).toBeVisible();

      // Switch to "Active" filter
      await filterActive.click();
      await expect(filterActive).toHaveClass(/active/);
      await expect(filterAll).not.toHaveClass(/active/);
      await expect(page.getByTestId('todo-1')).not.toBeVisible();
      await expect(page.getByTestId('todo-2')).toBeVisible();

      // Switch to "Completed" filter
      await filterCompleted.click();
      await expect(filterCompleted).toHaveClass(/active/);
      await expect(page.getByTestId('todo-1')).toBeVisible();
      await expect(page.getByTestId('todo-2')).not.toBeVisible();
    });

    test('should edit a todo title on double click', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Original Task');
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');

      // Double click to edit
      await todoText.dblclick();

      const editInput = page.getByTestId('edit-input-1');
      await expect(editInput).toBeVisible();
      await expect(editInput).toHaveValue('Original Task');

      // Type new value and press Enter
      await editInput.fill('Updated Task');
      await editInput.press('Enter');

      await expect(editInput).not.toBeVisible();
      await expect(todoText).toBeVisible();
      await expect(todoText).toHaveText('Updated Task');
    });

    test('should edit a todo title using the Edit button and blur commit', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Original Task');
      await input.press('Enter');

      const todoItem = page.getByTestId('todo-1');
      // Hover to make actions visible
      await todoItem.hover();

      const editButton = page.getByTestId('edit-1');
      await editButton.click();

      const editInput = page.getByTestId('edit-input-1');
      await expect(editInput).toBeVisible();

      await editInput.fill('Updated Task via Button');
      // Blur the input (click somewhere else, like the header)
      await page.locator('h1').click();

      await expect(editInput).not.toBeVisible();
      await expect(page.getByTestId('text-1')).toHaveText('Updated Task via Button');
    });

    test('should delete a todo', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Task to Delete');
      await input.press('Enter');

      const todoItem = page.getByTestId('todo-1');
      await todoItem.hover();

      const deleteButton = page.getByTestId('delete-1');
      await deleteButton.click();

      await expect(todoItem).not.toBeVisible();
      await expect(page.getByTestId('empty-state')).toBeVisible();
    });
  });

  test.describe('Negative Scenarios', () => {
    test('should not allow adding empty or whitespace-only todos', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      const addButton = page.getByTestId('add-button');

      // Empty input
      await input.focus();
      await expect(addButton).toBeDisabled();
      await input.press('Enter');
      await expect(page.getByTestId('empty-state')).toBeVisible();

      // Whitespace only
      await input.fill('   ');
      await expect(addButton).toBeDisabled();
      await input.press('Enter');
      await expect(page.getByTestId('empty-state')).toBeVisible();
    });

    test('should revert to original text when editing a todo to empty/whitespace', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Do not clear me');
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');
      await todoText.dblclick();

      const editInput = page.getByTestId('edit-input-1');
      await editInput.fill('');
      await editInput.press('Enter');

      await expect(todoText).toHaveText('Do not clear me');

      // Try again with whitespaces
      await todoText.dblclick();
      await editInput.fill('    ');
      await editInput.blur();

      await expect(todoText).toHaveText('Do not clear me');
    });
  });

  test.describe('Edge Cases', () => {
    test('should cancel editing when Escape key is pressed', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Original Task');
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');
      await todoText.dblclick();

      const editInput = page.getByTestId('edit-input-1');
      await editInput.fill('Changed Task');
      await editInput.press('Escape');

      await expect(editInput).not.toBeVisible();
      await expect(todoText).toHaveText('Original Task');
    });

    test('should render special characters and HTML tags safely', async ({ page }) => {
      const dangerousText = '<script>alert("hack")</script> & "escaped" < >';
      const input = page.getByTestId('todo-input');
      await input.fill(dangerousText);
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');
      await expect(todoText).toHaveText(dangerousText);
    });

    test('should handle layout of very long strings without breaking', async ({ page }) => {
      const longWord = 'a'.repeat(200);
      const input = page.getByTestId('todo-input');
      await input.fill(longWord);
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');
      await expect(todoText).toHaveText(longWord);

      const wordBreak = await todoText.evaluate(el => window.getComputedStyle(el).wordBreak);
      expect(wordBreak).toBe('break-word');
    });

    test('should handle filter state transitions correctly', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Task 1');
      await input.press('Enter');

      // Go to Active filter
      await page.getByTestId('filter-active').click();
      await expect(page.getByTestId('todo-1')).toBeVisible();

      // Mark it completed while in Active filter - it should disappear
      await page.getByTestId('toggle-1').click();
      await expect(page.getByTestId('todo-1')).not.toBeVisible();
      await expect(page.getByTestId('empty-filter-state')).toBeVisible();
      await expect(page.getByTestId('empty-filter-state')).toHaveText('No active todos.');

      // Go to Completed filter
      await page.getByTestId('filter-completed').click();
      await expect(page.getByTestId('todo-1')).toBeVisible();

      // Mark it active while in Completed filter - it should disappear
      await page.getByTestId('toggle-1').click();
      await expect(page.getByTestId('todo-1')).not.toBeVisible();
      await expect(page.getByTestId('empty-filter-state')).toBeVisible();
      await expect(page.getByTestId('empty-filter-state')).toHaveText('No completed todos.');
    });

    test('should revert to initial empty state when last todo is deleted', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Task');
      await input.press('Enter');

      await expect(page.getByTestId('filters')).toBeVisible();
      await expect(page.getByTestId('footer')).toBeVisible();

      await page.getByTestId('todo-1').hover();
      await page.getByTestId('delete-1').click();

      await expect(page.getByTestId('empty-state')).toBeVisible();
      await expect(page.getByTestId('filters')).not.toBeVisible();
      await expect(page.getByTestId('footer')).not.toBeVisible();
    });
  });

  test.describe('Boundary Value Analysis (BVA)', () => {
    test('input character length boundaries (0, 1, 200, 201)', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      const addButton = page.getByTestId('add-button');

      // 0 characters (empty): Already covered, Add is disabled.
      await expect(addButton).toBeDisabled();

      // 1 character: Boundary low
      await input.fill('a');
      await expect(addButton).toBeEnabled();
      await input.press('Enter');
      await expect(page.getByTestId('text-1')).toHaveText('a');

      // 200 characters: Boundary high (max length)
      const maxText = 'b'.repeat(200);
      await input.fill(maxText);
      await expect(addButton).toBeEnabled();
      await input.press('Enter');
      await expect(page.getByTestId('text-2')).toHaveText(maxText);

      // 201 characters: Attempt to fill more than 200 characters
      await input.click();
      await input.clear();
      await input.pressSequentially('c'.repeat(201), { delay: 1 });

      const expectedTruncated = 'c'.repeat(200);
      await expect(input).toHaveValue(expectedTruncated);
      await expect(addButton).toBeEnabled();
      await input.press('Enter');
      await expect(page.getByTestId('text-3')).toHaveText(expectedTruncated);
    });

    test('edit input character length boundaries (0, 1, 200, 201)', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Task');
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');

      // Boundary 0: Empty edit (covered in negative scenarios, reverts)

      // Boundary 1: 1 character
      await todoText.dblclick();
      const editInput = page.getByTestId('edit-input-1');
      await editInput.fill('x');
      await editInput.press('Enter');
      await expect(todoText).toHaveText('x');

      // Boundary 200: 200 characters
      await todoText.dblclick();
      const maxText = 'y'.repeat(200);
      await editInput.fill(maxText);
      await editInput.press('Enter');
      await expect(todoText).toHaveText(maxText);

      // Boundary 201: Truncation at 200 characters
      await todoText.dblclick();
      await editInput.click();
      await editInput.press('Control+a');
      await editInput.press('Backspace');
      await editInput.pressSequentially('z'.repeat(201), { delay: 1 });

      const expectedTruncated = 'z'.repeat(200);
      await expect(editInput).toHaveValue(expectedTruncated);
      await editInput.press('Enter');
      await expect(todoText).toHaveText(expectedTruncated);
    });
  });

  test.describe('Negative Scenarios', () => {

    test('should not enable the add button when the input is empty', async ({ page }) => {
      const addButton = page.getByTestId('add-button');
      const input = page.getByTestId('todo-input');

      await expect(input).toHaveValue('');
      await expect(addButton).toBeDisabled();

      // Pressing Enter on empty input must not create a todo
      await input.press('Enter');
      await expect(page.getByTestId('empty-state')).toBeVisible();
    });

    test('should not enable the add button for whitespace-only input', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('     ');

      await expect(page.getByTestId('add-button')).toBeDisabled();
      await input.press('Enter');
      await expect(page.getByTestId('empty-state')).toBeVisible();
    });


    test('should not show filter tabs when there are no todos', async ({ page }) => {
      await expect(page.getByTestId('filters')).not.toBeVisible();
    });


    test('should not show the footer counter bar when there are no todos', async ({ page }) => {
      await expect(page.getByTestId('footer')).not.toBeVisible();
    });

    test('should not keep filter tabs or footer visible after the last todo is deleted', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Temporary task');
      await input.press('Enter');

      await expect(page.getByTestId('filters')).toBeVisible();
      await expect(page.getByTestId('footer')).toBeVisible();

      await page.getByTestId('todo-1').hover();
      await page.getByTestId('delete-1').click();

      await expect(page.getByTestId('filters')).not.toBeVisible();
      await expect(page.getByTestId('footer')).not.toBeVisible();
      await expect(page.getByTestId('empty-state')).toBeVisible();
    });


    test('should not overwrite a todo with an empty edit value', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Keep this');
      await input.press('Enter');

      const todoText = page.getByTestId('text-1');
      await todoText.dblclick();

      const editInput = page.getByTestId('edit-input-1');
      await editInput.fill('');
      await editInput.press('Enter');

      await expect(todoText).toHaveText('Keep this');
    });


    test('should not save a todo edit when Escape is pressed', async ({ page }) => {
      await page.getByTestId('todo-input').fill('Original');
      await page.getByTestId('todo-input').press('Enter');

      await page.getByTestId('text-1').dblclick();
      const editInput = page.getByTestId('edit-input-1');
      await editInput.fill('Changed');
      await editInput.press('Escape');

      await expect(page.getByTestId('text-1')).toHaveText('Original');
      await expect(editInput).not.toBeVisible();
    });


    test('should not show completed todos under the Active filter', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Completed Task');
      await input.press('Enter');
      await input.fill('Active Task');
      await input.press('Enter');

      await page.getByTestId('toggle-1').click(); // complete Todo 1

      await page.getByTestId('filter-active').click();

      await expect(page.getByTestId('todo-1')).not.toBeVisible();
      await expect(page.getByTestId('todo-2')).toBeVisible();
    });


    test('should not show active todos under the Completed filter', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Done Task');
      await input.press('Enter');
      await input.fill('Pending Task');
      await input.press('Enter');

      await page.getByTestId('toggle-1').click(); // complete Todo 1

      await page.getByTestId('filter-completed').click();

      await expect(page.getByTestId('todo-1')).toBeVisible();
      await expect(page.getByTestId('todo-2')).not.toBeVisible();
    });


    test('should not include completed todos in the items-left counter', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Task A');
      await input.press('Enter');
      await input.fill('Task B');
      await input.press('Enter');

      await expect(page.getByTestId('counter')).toHaveText('2 items left');

      await page.getByTestId('toggle-1').click();

      await expect(page.getByTestId('counter')).toHaveText('1 item left');
      await expect(page.getByTestId('counter')).not.toHaveText('2 items left');
    });


    test('should not retain input text after a todo has been successfully added', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.fill('Buy milk');
      await input.press('Enter');

      await expect(input).toHaveValue('');
      await expect(input).not.toHaveValue('Buy milk');
    });


    test('should not execute or inject HTML when a todo contains script or HTML tags', async ({ page }) => {
      const xssPayload = '<script>alert("xss")</script><b>bold</b>';
      await page.getByTestId('todo-input').fill(xssPayload);
      await page.getByTestId('todo-input').press('Enter');

      // Must display as literal text, not rendered HTML
      await expect(page.getByTestId('text-1')).toHaveText(xssPayload);

      // Confirm no <script> or <b> tag was injected into the todo item's inner HTML
      const innerHTML = await page.getByTestId('todo-1').innerHTML();
      expect(innerHTML).not.toContain('<script>');
      expect(innerHTML).not.toContain('<b>bold</b>');
    });


    test('should not change the completion state of other todos when one is toggled', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      for (const text of ['Task 1', 'Task 2', 'Task 3']) {
        await input.fill(text);
        await input.press('Enter');
      }

      await page.getByTestId('toggle-2').click();

      await expect(page.getByTestId('todo-1')).not.toHaveClass(/completed/);
      await expect(page.getByTestId('todo-2')).toHaveClass(/completed/);
      await expect(page.getByTestId('todo-3')).not.toHaveClass(/completed/);
    });

    test('should not accept more than 200 characters in the todo input', async ({ page }) => {
      const input = page.getByTestId('todo-input');
      await input.pressSequentially('a'.repeat(201), { delay: 1 });
      const value = await input.inputValue();
      expect(value.length).toBeLessThanOrEqual(200);
    });

  });

});

