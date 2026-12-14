import { readFileSync } from 'node:fs'
import { type Page, expect, test } from '@playwright/test'

const odd = 'test-programs/every-field-different.mk2'

const open = async (page: Page) => {
  await page.goto('/e2e/fake-keyboard.html')
  await page.getByRole('button', { name: 'Connect keyboard' }).click()
  await expect(page.getByText('Keyboard connected')).toBeVisible()
}
const storedKnob = (page: Page, slot: number) =>
  page.evaluate(
    (s) => (window as unknown as { keyboardMemory: Uint8Array[] }).keyboardMemory[s]?.[91],
    slot,
  )
const setK1 = async (page: Page, value: string) => {
  await page.getByLabel('K1 CC').fill(value)
  await page.getByLabel('K1 CC').blur()
}

test('gives K1 its own number and writes it', async ({ page }) => {
  await open(page)
  const shared = page.getByRole('list', { name: 'Shared numbers' })
  await expect(shared).toContainText('K1, Joystick up, and Joystick down')
  await setK1(page, '9')
  await expect(shared).toBeHidden()
  expect(await storedKnob(page, 1)).toBe(1)

  await page.getByRole('button', { name: 'Write to keyboard' }).click()
  await expect(page.getByText('Stored on the keyboard.')).toBeVisible()
  expect(await storedKnob(page, 1)).toBe(9)
  expect(await storedKnob(page, 0)).toBe(9)

  await page.getByRole('button', { name: 'Earlier versions' }).click()
  await page.getByRole('button', { name: /^Load (?!Factory)/ }).click()
  await expect(page.getByLabel('K1 CC')).toHaveValue('1')
  await expect(page.getByText('Program 1 changed', { exact: true })).toBeVisible()
})

test('tells how to select a program that is not in use', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: 'Program 3' }).click()
  await setK1(page, '30')
  await page.keyboard.press('ControlOrMeta+s')
  await expect(page.getByText('hold PROG SELECT and press pad 3')).toBeVisible()
  expect(await storedKnob(page, 3)).toBe(30)
  expect(await storedKnob(page, 0)).toBe(1)
})

test('keeps a written program when the keyboard was connected again just before', async ({
  page,
}) => {
  await open(page)
  await setK1(page, '9')
  await page.evaluate(() =>
    (window as unknown as { reconnectKeyboard: () => void }).reconnectKeyboard(),
  )
  await page.waitForTimeout(150)
  await page.getByRole('button', { name: 'Write to keyboard' }).click()
  await expect(page.getByText('Stored on the keyboard.')).toBeVisible()
  await page.waitForTimeout(600)
  await expect(page.getByLabel('K1 CC')).toHaveValue('9')
})

test('asks before it closes with a number that is still being typed', async ({ page }) => {
  await open(page)
  await page.getByLabel('K1 CC').click()
  await page.keyboard.type('9')
  const asked = page.waitForEvent('dialog')
  const closed = page.close({ runBeforeUnload: true })
  const dialog = await asked
  expect(dialog.type()).toBe('beforeunload')
  await dialog.accept()
  await closed
})

for (const [value, message] of [
  ['200', 'The knob CC is 200, but the keyboard has 0 to 127.'],
  ['', 'The knob CC is empty.'],
] as const) {
  test(`does not write the value "${value}"`, async ({ page }) => {
    await open(page)
    await setK1(page, value)
    await expect(page.getByText(message)).toBeVisible()
    await expect(page.getByRole('button', { name: 'Write to keyboard' })).toBeDisabled()
    await page.getByRole('button', { name: 'Discard' }).click()
    await expect(page.getByLabel('K1 CC')).toHaveValue('1')
  })
}

test('opens an Akai file and saves the same bytes', async ({ page }) => {
  await open(page)
  await page.getByLabel('Program file').setInputFiles(odd)
  await expect(page.getByLabel('Arpeggiator Tempo', { exact: true })).toHaveValue('150')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Save file' }).click()
  expect(readFileSync(await (await download).path())).toEqual(readFileSync(odd))
})

test('refuses a file that is not a program', async ({ page }) => {
  await open(page)
  await page.getByLabel('Program file').setInputFiles('package.json')
  await expect(page.getByRole('alert')).toContainText('package.json: This is not a program')
})

for (const width of [1440, 390]) {
  test(`fits a window ${width} px wide`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    await page.getByLabel('Program file').setInputFiles(odd)
    await expect(page.getByLabel('K1 CC')).toHaveValue('100')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    await page.screenshot({ path: `test-results/${width}-changed.png`, fullPage: true })
    await page.getByRole('button', { name: 'Discard' }).click()
    await page.screenshot({ path: `test-results/${width}.png`, fullPage: true })
  })
}
