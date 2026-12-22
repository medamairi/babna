#!/usr/bin/python3.12
"""A bare WebKitGTK window of exactly 390x844 for scroll-check.mjs (MiniBrowser cannot go under 447 px wide)."""
import gi

gi.require_version("Gtk", "3.0")
gi.require_version("WebKit2", "4.1")
from gi.repository import Gtk, WebKit2  # noqa: E402

context = WebKit2.WebContext.new_ephemeral()
context.set_automation_allowed(True)


def started(_context, session):
    info = WebKit2.ApplicationInfo()
    info.set_name("MiniBrowser")
    info.set_version(WebKit2.get_major_version(), WebKit2.get_minor_version(), WebKit2.get_micro_version())
    session.set_application_info(info)
    view = WebKit2.WebView(web_context=context, is_controlled_by_automation=True)
    window = Gtk.Window(type=Gtk.WindowType.POPUP)
    window.set_default_size(390, 844)
    window.add(view)
    window.show_all()
    session.connect("create-web-view", lambda _s: view)


context.connect("automation-started", started)
Gtk.main()
