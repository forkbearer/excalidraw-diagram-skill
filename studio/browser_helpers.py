"""Shared Playwright actions for studio browser checks."""
import re

from playwright.sync_api import expect


def click(page, label):
    page.get_by_role("button", name=label, exact=True).click()


def compare(page):
    click(page, "Compare versions")
    dialog = page.get_by_role("dialog", name=re.compile("Compare"))
    expect(dialog).to_be_visible()
    return dialog
