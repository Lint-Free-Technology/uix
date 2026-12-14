"""Bound log messages sent by a WebSocket client."""

import logging
from time import monotonic

_LOGGER = logging.getLogger("custom_components.uix.connection")
_SUBSCRIPTION_KEY = object()
_WINDOW_SECONDS = 60
_MESSAGE_LIMIT = 20
_MAX_LENGTH = 1000
_TRUNCATED = "... [truncated]"


class _ClientLogLimiter:
    """Track one connection's fixed window until its subscriptions close."""

    def __init__(self):
        self.started = monotonic()
        self.count = 0
        self.suppressed = False

    def __call__(self):
        """Clear state when Home Assistant closes the connection."""
        self.started = 0
        self.count = 0
        self.suppressed = False

    def allow(self, user_id):
        now = monotonic()
        if now - self.started >= _WINDOW_SECONDS:
            self.started = now
            self.count = 0
            self.suppressed = False
        if self.count >= _MESSAGE_LIMIT:
            if not self.suppressed:
                _LOGGER.info("Client-supplied UIX log messages suppressed for user %s (connection rate limit)", user_id)
                self.suppressed = True
            return False
        self.count += 1
        return True


def log_client_message(connection, message):
    """Log a bounded single-line message for the authenticated user."""
    limiter = connection.subscriptions.get(_SUBSCRIPTION_KEY)
    if limiter is None:
        limiter = _ClientLogLimiter()
        connection.subscriptions[_SUBSCRIPTION_KEY] = limiter
    user_id = connection.user.id
    if not limiter.allow(user_id):
        return
    truncated = len(message) > _MAX_LENGTH
    message = message[:_MAX_LENGTH - len(_TRUNCATED) if truncated else _MAX_LENGTH]
    message = "".join(character if character.isprintable() else " " for character in message)
    if truncated:
        message += _TRUNCATED
    _LOGGER.info("Client-supplied UIX log message from user %s: %s", user_id, message)
