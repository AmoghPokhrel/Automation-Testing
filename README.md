QA Exercise - Amogh Pokhrel

Project Overview:
This project contain the automation testing scripts for tow different Features:
1. todo-app
2. product-search page.

Setup:
1. Opened a new terminal on Antigravity for the project.
2. Created a folder named 'qa-exercise' using command "mkdir qa-exercise" and opened the file.
3. Added todo-app within the folder.
4. Created a 'tests' folder within the qa-exercise folder using command "mkdir tests".
5. Initialize node project within thw folder using "npm init -y".
6. Installed required packages using the command "npm install -D @playwright/test".
7. Installed browser using the command "npx playwright install chromium".
8. Created playwright.config.ts file and added the code block :

import { defineConfig } from '@playwright/test';
export default defineConfig({
  testDir: './tests',
  use: { baseURL: 'http://localhost:8080' },
  reporter: 'list',
});

9. Updated package.json file for test run with:

"scripts": { "test": "playwright test" }

Running the App:
Open a new terminal with command "npx http-server -p 8080 -c-1".

Running the Tests:
use command "npm test" to run the tests.

Project Structure:
    qa-exercise/
    ├── todo-app.html            
    ├── product-search.html      
    ├── playwright.config.ts
    ├── package.json
    ├── ASSUMPTIONS.md
    ├── README.md
    └── tests/
        ├── todo.spec.ts          
        └── product-search.spec.ts

My Approach:

Feature A:Todo App
I read the complete todo-app.html file to understand the functionality of the app. After a walkthrough I prepared the test that covers all the negative, positive, edge case and boundry value testing to ensure complete overall testing. I paid my special attention to the negative cases and boundry conditions.The test covers adding, toggling, deleting, editing and filtering.

Feature B: Product Search Page
I followed the TDD (Test Driven Development) approach to develop the test cases. First I prepared the test cases, then I executed the test cases and checked the output. Test failed initally as there was no build for the automation script to execute. I then used AI and build a product_search.html file on antigravity with the requirements listed on the assignment document. I then used the scripts in order to execute the testing on the product_search.html build and got partally satisfied output on the initial try. I executed it further untill all the tests passed. Assumptions about the functionality gaps are documented in the Assumption.md.

Time Spent:
Approximately 4-5 hours total.

What I would do with more time:
1. Test more boundry values.
2. Test accross multiple environments.
3. Test more scenarios and edge cases
4. Test across multiple browsers.
