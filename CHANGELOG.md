# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-13

### Added

- First version of the StreamLabs integration (cloud): one device per home with daily, monthly and yearly water usage (liters) and an away-mode switch.
- Scene trigger `away_mode_changed`, scene actions `set_away_mode` and `refresh_usage`, dashboard widget `water_usage`, and a connection-test button.
- Manifest texts and documentation in English, French, German and Spanish; new cover image.

### Removed

- The template demo devices, weather provider, scene entries and widget.

[Unreleased]: https://github.com/gboulvin/gladys-streamlabs/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-streamlabs/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-streamlabs/releases/tag/v1.1.0
