# App iframe test exception

Home Assistant Container does not provide Supervisor add-on app panels, so these regressions use Node to exercise app iframe setup, routing, state propagation, and the app-panel hook. This exception applies only to app iframe coverage and must not be used for other tests. Replace it with real Home Assistant tests if an appropriate Supervisor-backed test environment becomes available.
