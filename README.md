# Postman API Testing with Newman

[![API tests](https://github.com/akash0107/postman-api-testing-newman/actions/workflows/api-tests.yml/badge.svg)](https://github.com/akash0107/postman-api-testing-newman/actions/workflows/api-tests.yml)
![Postman](https://img.shields.io/badge/Postman-collection%20v2.1-FF6C37?logo=postman&logoColor=white)
![Newman](https://img.shields.io/badge/Newman-6-FF6C37)

A Postman collection that tests the [Restful Booker](https://restful-booker.herokuapp.com/apidoc/index.html) API end to end, and runs headless with Newman in GitHub Actions on every push. It covers authentication, the full booking lifecycle, negative and security cases, data-driven runs, and six real API defects found while building it.

**75 assertions across 29 requests**, plus a data-driven run over 6 guest profiles.

## What this repo shows

| Area | How it's done |
| --- | --- |
| **Request chaining** | Token, booking id and payloads flow between requests through collection variables |
| **Self-contained data** | Every folder creates the data it needs and deletes it afterwards, so folders run alone and in any environment |
| **Contract checks** | JSON Schema validation (`pm.response.to.have.jsonSchema`) on create and read responses, with `additionalProperties: false` to catch unexpected fields |
| **Independent oracles** | Each response is compared with the payload that was sent, not with an earlier response |
| **Reusable scripting** | A collection-level `utils` object builds bookings, dates and data-file fallbacks, so request scripts stay short |
| **Auth variants** | Token cookie for PUT and DELETE, Basic auth for PATCH, and refusals for missing, forged and wrong credentials |
| **Data-driven** | `data/bookings.csv` drives create, read and delete for 6 guest profiles: zero price, no deposit, accented names, a 28-night stay |
| **Non-functional** | A response-time budget on every request, set per environment |
| **Defect tracking** | Known defects are pinned as tests of today's behaviour, so the suite tells you the day each is fixed |
| **CI** | Every push runs against a private copy of the API started inside the job; a nightly job runs against the public instance |
| **Reporting** | htmlextra HTML report, JUnit XML, and a per-folder results table in the GitHub job summary |

## Collection map

| Folder | Requests | What it proves |
| --- | :-: | --- |
| 01 Health | 1 | The API is up before anything else runs |
| 02 Auth | 2 | A token is issued for valid credentials and refused for a wrong password |
| 03 Booking lifecycle | 8 | Create → read → search → replace (PUT) → patch → read as XML → delete → confirm gone |
| 04 Negative and security | 9 | Updates without, or with forged or wrong, credentials are refused and change nothing; bad payloads get 400; unknown ids get 404 |
| 05 Data-driven bookings | 3 | Create, read and delete one booking per CSV row, or one random booking without a file |
| 06 Known defects | 6 | Pins the defects listed below |

## Defects found

| Id | Request | Today | Expected |
| --- | --- | --- | --- |
| DEF-01 | Create a booking with checkout before checkin | 200, booking stored | 400 |
| DEF-02 | Create a booking with `totalprice: "abc"` | 200, price stored as `null` | 400 |
| DEF-03 | Create a booking without `firstname` | 500 Internal Server Error | 400 with a field message |
| DEF-04 | Request a token with a wrong password | 200 with `{"reason":"Bad credentials"}` | 401 |
| DEF-05 | Delete a booking id that doesn't exist | 405 Method Not Allowed | 404 |
| DEF-06 | Read a booking with `Accept: application/xml` | XML body sent as `text/html` | `application/xml` |

Each defect test asserts the current behaviour. When the API is fixed, that test fails, and the fix is to flip the assertion to the expected behaviour and move it into the main folders.

## Run it

### In the Postman app

1. Import `collections/restful-booker.postman_collection.json`.
2. Import both files in `environments/` and select **Restful Booker - public**.
3. Run the collection with the Collection Runner. For the data-driven run, choose folders 02 and 05 and select `data/bookings.csv`.

### With Newman

Requires Node.js 20+.

```bash
npm ci
npm run test:public     # against https://restful-booker.herokuapp.com
npm run test:local      # against a local copy on :3001 (see below)
npm run test:data       # data-driven run over data/bookings.csv
npm run summary         # per-folder table from the last run
```

Reports land in `reports/`: `report.html` (htmlextra), `junit.xml` and `run.json`.

To run the API locally:

```bash
git clone https://github.com/mwinteringham/restful-booker && cd restful-booker
npm install && npm start   # listens on http://localhost:3001
```

## Design decisions

- **CI never depends on a shared public server.** The public instance resets every 10 minutes and other people's runs write to it. Pull requests therefore test a fresh copy started inside the job, and the public instance gets a separate nightly run that reports drift without blocking anyone.
- **Folders own their data.** A folder that relied on data from another one would fail when run alone and hide the real cause. Setup and cleanup requests are named as such, so the report reads clearly.
- **Compare with what was sent.** A test that compares a GET with the POST response passes even if both are wrong in the same way. Every check here compares with the original payload.
- **Pin defects instead of skipping them.** A skipped test is forgotten. A pinned one shows up in every report and fails when the behaviour changes.
- **Credentials live in environments.** `admin` / `password123` are the public demo credentials from the API's own docs. Pointing the suite at a real system only needs a different environment file or `--env-var` overrides in CI, with secrets kept in the CI store.

## Project structure

```
├── collections/restful-booker.postman_collection.json
├── environments/
│   ├── local.postman_environment.json     http://localhost:3001, 1 s budget
│   └── public.postman_environment.json    public instance, 3 s budget
├── data/bookings.csv                      6 guest profiles for the data-driven run
├── scripts/summary.mjs                    Newman JSON → GitHub job summary table
└── .github/workflows/api-tests.yml        Hermetic run on push, public run nightly
```

---

Built by [Akash Debnath](https://akashdebnath.in), Senior SDET.
