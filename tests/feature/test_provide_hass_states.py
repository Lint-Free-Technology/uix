"""Regression coverage for the provideHassStates helper."""

import subprocess
from pathlib import Path

import pytest
from playwright.sync_api import Page


ROOT = Path(__file__).resolve().parent.parent.parent


@pytest.fixture
def states_page(page: Page) -> Page:
    fixture = subprocess.check_output([
        str(ROOT / "node_modules" / ".bin" / "esbuild"), "tests/fixtures/hass-states-context.ts",
        "--bundle", "--platform=browser", "--format=iife", "--global-name=UixHassStates",
    ], cwd=ROOT, text=True)
    page.set_content("<html><body></body></html>")
    page.add_script_tag(content=fixture)
    page.evaluate("""() => {
      const {ContextProvider, createContext} = window.UixHassStates;
      const host = document.createElement('div');
      document.body.append(host);
      const hass = {};
      // Home Assistant 2027.1 exposes states as a lazy getter.
      Object.defineProperty(hass, 'states', {get: () => ({}), enumerable: true, configurable: true});
      window.test = {
        host, hass, errors: [],
        provider: new ContextProvider(host, {context: createContext('states'), initialValue: {}}),
      };
      window.addEventListener('error', event => {
        event.preventDefault();
        window.test.errors.push(event.error?.message ?? event.message);
      });
      window.addCard = throws => {
        const card = document.createElement('div');
        card.seen = [];
        Object.defineProperty(card, 'hass', {set(value) {
          if (throws) throw new Error('card failed');
          card.seen.push(value.states.light?.state);
        }});
        host.append(card);
        card.stop = window.UixHassStates.provideHassStates(card, () => window.test.hass);
        return card;
      };
    }""")
    return page


def test_failing_card_does_not_block_other_cards(states_page: Page) -> None:
    page = states_page
    page.evaluate("window.failing = addCard(true); window.working = addCard(false)")
    page.evaluate("test.provider.setValue({light: {state: 'on'}})")
    page.wait_for_function("test.errors.length > 1")
    # The first value is the provider's initial, empty states
    assert page.evaluate("working.seen") == [None, "on"]
    assert page.evaluate("test.errors") == ["card failed", "card failed"]


def test_removed_card_unsubscribes_at_next_update(states_page: Page) -> None:
    page = states_page
    page.evaluate("window.card = addCard(false)")
    assert page.evaluate("test.provider.subscriptions.size") == 1
    page.evaluate("card.remove()")
    page.evaluate("test.provider.setValue({light: {state: 'on'}})")
    assert page.evaluate("card.seen") == [None]
    assert page.evaluate("test.provider.subscriptions.size") == 0
