import { test, expect } from '@playwright/test'

test.describe('Authentication Flow', () => {
  test('should display sign in page', async ({ page }) => {
    await page.goto('/auth/signin')
    await expect(page.getByRole('heading', { name: 'Welcome back' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible()
  })

  test('should display sign up page', async ({ page }) => {
    await page.goto('/auth/signup')
    await expect(page.getByRole('heading', { name: 'Create your account' })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Create Account' })).toBeVisible()
  })

  test('should navigate between sign in and sign up', async ({ page }) => {
    await page.goto('/auth/signin')
    await page.getByRole('link', { name: 'Sign up' }).click()
    await expect(page).toHaveURL('/auth/signup')
    
    await page.getByRole('link', { name: 'Sign in' }).click()
    await expect(page).toHaveURL('/auth/signin')
  })

  test('should show validation errors on sign up', async ({ page }) => {
    await page.goto('/auth/signup')
    
    await page.getByLabel('Email').fill('test@example.com')
    await page.getByLabel('Password', { exact: true }).fill('short')
    await page.getByLabel('Confirm Password').fill('different')
    
    await page.getByRole('button', { name: 'Create Account' }).click()
    
    await expect(page.getByText('Passwords do not match')).toBeVisible()
  })
})

test.describe('Landing Page', () => {
  test('should display landing page content', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { name: /Transform Your Syllabus/i })).toBeVisible()
    await expect(page.getByRole('link', { name: 'Start Compiling' })).toBeVisible()
  })

  test('should navigate to sign up from landing page', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('link', { name: 'Get Started' }).first().click()
    await expect(page).toHaveURL('/auth/signup')
  })
})
