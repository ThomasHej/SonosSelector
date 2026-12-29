"""Constants for Sonos Selector."""

DOMAIN = "sonos_selector"
VERSION = "0.12.0"
FRONTEND_URL = f"/{DOMAIN}_static/sonos-selector-card.js"

# Sonos playlists created by us are namespaced so we never touch the user's own.
PLAYLIST_PREFIX = "HA: "
