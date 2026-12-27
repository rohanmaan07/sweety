# Sweety – Blood Glucose Tracker

A small web app where a diabetes patient records up to 4 blood glucose readings
a day and views daily and monthly reports.

**Stack:** React (Vite), Node.js + Express, PostgreSQL, Redis (optional)

| Readings | Reports |
| --- | --- |
| ![Readings page](docs/screenshots/readings.png) | ![Reports page](docs/screenshots/reports.png) |

More screenshots are in [docs/screenshots](docs/screenshots).

### Demo (2 minutes)

![Demo of the app](docs/demo.gif)

[Download the video](docs/demo.mp4?raw=true) for a sharper version you can pause.

## Requirements

- Node.js 22 or newer
- PostgreSQL
- Redis (optional): turns on the report cache and the reminder job

## Setup

```bash
# 1. Install dependencies
cd server && npm install
cd ../client && npm install

# 2. Configure the server, then edit .env and set JWT_SECRET
cd ../server
cp .env.example .env

# 3. Create the databases and tables
createdb sweety
createdb sweety_test
npm run db:migrate

# 4. Optional: add demo accounts with sample readings
npm run db:seed
```

The seed creates readings from the start of last month until today. It is safe to
run more than once.

| Demo account | Email | Password |
| --- | --- | --- |
| Patient | `demo@example.com` | `demo1234` |
| Doctor, can see the patient's reports | `doctor@example.com` | `demo1234` |

To use Redis, set `REDIS_URL=redis://localhost:6379` in `server/.env`. Without it
the app works the same, but reports are not cached and the worker does not start.

If your PostgreSQL needs a username and password, put them in both database URLs:
`postgres://user:password@localhost:5432/sweety`

## Run

```bash
cd server && npm run dev   # http://localhost:4000
cd client && npm run dev   # http://localhost:5173 (in a second terminal)
```

### Daily reminders (needs Redis)

```bash
cd server
npm run worker         # logs reminders every day at 21:00 in APP_TIMEZONE
npm run reminders:now  # same, and also runs the job once right away
```

The job logs one line for each patient with fewer than 4 readings that day.

## Tests

```bash
cd server && npm test      # uses TEST_DATABASE_URL, whose data is wiped
cd client && npm test      # reading form
```

The report cache tests run only when `TEST_REDIS_URL` is set. They flush that
Redis database, so use a separate one, such as `redis://localhost:6379/1`.

## API

All routes start with `/api` and use JSON. Login is kept in an httpOnly cookie.
Errors look like `{ "error": "message", "fields": { "value": "message" } }`;
`fields` is present only when the error belongs to a form field.

| Method | Route | Purpose |
| --- | --- | --- |
| POST | `/auth/register` | Create an account and log in; `role` is `PATIENT` (default) or `DOCTOR` |
| POST | `/auth/login` | Log in |
| POST | `/auth/logout` | Log out |
| GET | `/auth/me` | Current user |
| GET | `/readings?date=&page=1&limit=20` | List own readings, newest first; `date` is optional |
| POST | `/readings` | Add a reading: `{ date, slot, value }` |
| GET / PUT / DELETE | `/readings/:id` | View, edit or delete a reading |
| GET | `/reports/daily?date=` | Stats and readings for the date |
| GET | `/reports/month-to-date?date=` | Stats from the 1st of the month to the date |
| GET | `/reports/monthly?date=` | Stats for the whole previous month |
| GET | `/reports/trend?date=` | Readings from the 1st of the month to the date, for the chart |
| GET / POST | `/doctors` | Patient: list doctors with access, or add one: `{ email }` |
| DELETE | `/doctors/:id` | Patient: remove a doctor's access |
| GET | `/patients`, `/patients/:id` | Doctor: patients who shared their reports |
| GET | `/patients/:id/reports/...` | Doctor: the same four reports for that patient |

Slots: `MORNING`, `AFTER_BREAKFAST`, `AFTER_LUNCH`, `AFTER_DINNER`.
Dates: `YYYY-MM-DD`.

## Notes

### Assumptions

- "Today" is calculated in `APP_TIMEZONE` (default `Asia/Kolkata`) when checking
  for future dates.
- When a day already has 4 readings, adding another shows the "only 4 readings
  per day" message. Otherwise a repeated slot shows the "already have" message.
- Another user's reading returns 404, so the API does not reveal that it exists.
- Login lasts 7 days.
- Patients choose which doctor is assigned to them by adding the doctor's email,
  and can remove them at any time. Doctors can only view reports. Anyone can
  register as a doctor; a real product would verify them.
- "In target" uses general adult ranges: 80 to 130 mg/dL fasting and 70 to 180
  after meals; above 250 is shown as high and below 70 as low. They only colour
  the UI, are the same for everyone and are not medical advice.
- Cached reports are cleared when a reading changes and expire after 5 minutes.
  If Redis goes down, reports come straight from the database.

### With more time

- Add a Docker Compose file that starts PostgreSQL, Redis and the app together.
- Verify email addresses and add a password reset.
- Limit repeated login attempts.
- Send the daily reminder by email instead of only logging it.
- Let each patient set the target range their doctor gave them.
- Add automated end-to-end browser tests.
