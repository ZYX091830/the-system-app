# The System

A productivity app for Android that turns your real life into a game. Finish tasks and habits, earn XP and gold, rank up from F to S, and spend your gold on rewards you choose.

**[Download the latest APK](https://github.com/ZYX091830/the-system-app/releases/latest)**

## How it works

1. Add your tasks and daily habits.
2. Complete them to earn XP and gold. Harder ones pay more.

| Difficulty | XP | Gold |
|---|---|---|
| Low | 15 | 5 |
| Medium | 30 | 10 |
| High | 60 | 25 |

3. Level up, raise your rank, and unlock titles and achievements.
4. Buy your own custom rewards with gold.

Miss a daily quest and you may get a **Penalty Quest**: finish one focus session that day or lose 50 XP.

## Features

- **Today, Tasks and Habits:** your daily quests, plus suggestions for when you have free time.
- **Focus:** timed sessions (15, 25 or 45 minutes) that earn XP.
- **Gates:** break a big project into steps and clear them.
- **Providence:** long-term goals with milestones.
- **Calendar and Journal:** plan your days and record them.
- **Money:** accounts, transfers, entries and budgets.
- **Fitness:** workout routines, a routine generator and step logging. General guidance only, not medical advice.
- **Star Stream:** story-style Scenarios, Stigmas (timed badges) and Fables.
- **Oracle:** an assistant for plans, summaries and recommendations. It works offline with built-in rules, or can connect to a local AI server such as Ollama.
- **Themes:** Default, Astral Nexus and Constellation, in dark or light.

## Install

1. Download `app-release.apk` from the link above.
2. Open it. If Android blocks it, allow installs from your browser.
3. Open the app and allow notifications if you want reminders.

## Backup and restore

Your data is stored on your device. There is no account and no cloud sync, so **uninstalling the app erases your data**. Back up regularly.

- **Save backup:** opens the share menu so you can save a `.json` file to Drive or Files.
- **Copy JSON:** copies your backup as text.
- **Restore file** or **Restore by pasting JSON:** brings it back.

If you connect the Oracle to an AI server, what you ask it is sent to that server.

## For developers

Built with HTML, JavaScript and [Capacitor 6](https://capacitorjs.com). The app lives in `www/index.html`.

Every push to `main` builds a signed APK with GitHub Actions. To build your own fork, add these repository secrets:

- `KEYSTORE_BASE64`: your signing keystore, base64 encoded (key alias `thesystem`)
- `KEYSTORE_PASSWORD`: its password
