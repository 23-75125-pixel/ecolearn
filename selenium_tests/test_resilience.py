"""Slow-network and recovery behaviour, dialogs, and forms that keep what the person typed.

Requirements covered: NFR-10 (clear error and empty states), NFR-12 (a friendly
page for an unknown address), NFR-14 (the app says so when the connection is
lost), NFR-15 (dialogs work with the keyboard), and sign-in forms that do not
wipe a typed email after a failed attempt.
"""

from selenium.webdriver import ActionChains
from selenium.webdriver.common.by import By
from selenium.webdriver.common.keys import Keys

from selenium_tests.base import SeleniumTestBase
from selenium_tests.config import ACCOUNTS


class UnknownPageTests(SeleniumTestBase):
    def test_an_unknown_address_shows_a_friendly_page_with_a_way_home(self):
        self.open("/this-page-does-not-exist")
        self.wait_for_text("Page not found")
        self.assertIn("404", self.body_text())
        self.assertTrue(self.driver.find_elements(By.XPATH, "//a[normalize-space(.)='Go to home']"))


class KeptInputTests(SeleniumTestBase):
    def test_a_failed_sign_in_keeps_the_email_that_was_typed(self):
        email = ACCOUNTS["student"]["email"]
        self.open("/login")
        self.type_into("#email", email)
        self.type_into("#password", "not-the-password")
        self.click_button("Sign in")
        self.wait_for_text("Invalid email or password.")
        self.assertEqual(self.find("#email").get_attribute("value"), email)

    def test_a_failed_registration_keeps_the_names_that_were_typed(self):
        self.open("/register")
        self.type_into("#firstName", "Juan")
        self.type_into("#lastName", "Dela Cruz")
        self.click_button("Create account")
        self.wait_for_text("Enter a valid email address.")
        self.assertEqual(self.find("#firstName").get_attribute("value"), "Juan")
        self.assertEqual(self.find("#lastName").get_attribute("value"), "Dela Cruz")


class DialogKeyboardTests(SeleniumTestBase):
    def test_escape_closes_the_sign_out_confirmation_and_keeps_the_session(self):
        self.login("student")
        self.click_button("Sign out")
        self.wait_for_text("Please confirm")
        ActionChains(self.driver).send_keys(Keys.ESCAPE).perform()
        self.wait.until(lambda d: "Please confirm" not in self.body_text())
        self.assertEqual(self.path, ACCOUNTS["student"]["home"])

    def test_the_confirmation_puts_the_safe_choice_in_focus(self):
        self.login("student")
        self.click_button("Sign out")
        self.wait_for_text("Please confirm")
        self.wait.until(lambda d: d.switch_to.active_element.text.strip() == "Cancel")


class ConnectionBannerTests(SeleniumTestBase):
    def test_the_app_says_so_when_the_connection_is_lost_and_when_it_returns(self):
        self.open("/login")
        self.find("#email")
        try:
            self.driver.set_network_conditions(offline=True, latency=0, download_throughput=-1, upload_throughput=-1)
            self.wait_for_text("You're offline")
        finally:
            self.driver.set_network_conditions(offline=False, latency=0, download_throughput=-1, upload_throughput=-1)
        self.wait.until(lambda d: "You're offline" not in self.body_text())
