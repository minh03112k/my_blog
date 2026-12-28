{
  "slug": "backend-in-practice",
  "title": "Senior backend interview prep",
  "description": "Explore 12 interactive diagrams and rehearse 36 interview questions on Node.js, TypeScript, system design and data migration.",
  "category": "Backend & Data",
  "tags": [
    "System design",
    "Node.js",
    "TypeScript",
    "PostgreSQL",
    "MongoDB",
    "ETL",
    "Streams",
    "Read replicas",
    "URL shortener",
    "Data migration"
  ],
  "date": "2026-12-28",
  "kind": "outline"
}
---

## Run a 30-minute mock interview

Use a timer and speak in English. Keep the sample answers closed until you finish each attempt. Choose one set of six chapters. Chapters 1 to 6 cover system design and data pipelines. Chapters 7 to 12 focus on senior Node.js and TypeScript questions.

1. **Minutes 0 to 2.** Give the introduction below. Leave time for one question about your role.
2. **Minutes 2 to 26.** Spend four minutes on each of your six chapters. Take 90 seconds for your opening answer and a minute for each of the two follow-ups. Use the last 30 seconds to score yourself. Save the diagrams and code for review.
3. **Minutes 26 to 30.** Pick the answer where you struggled most. Read the worked example, look away and try again in your own words.

## Open with your own experience

> Tell me about a backend feature you owned. What was difficult about it, and how did you know the result was better?

Choose one project you can discuss. Give yourself 60 to 90 seconds. Name the user problem, your responsibility and a decision you made. Finish with a result you can support. If you have no timing data, describe the behavior you verified.

Try this opening and replace the blanks with your own details.

> I worked on `___` for `___`. I was responsible for `___`. We had to choose between `___` and `___`. I chose `___` because `___`. I checked the result by `___`.

A partner can interrupt with "Which part did you personally implement?" Practice answering that in one sentence.

## Pick a shorter practice session

- For a system design round, start with [the URL shortener](#/article/designing-short-links). Then [investigate a failed redirect](#/article/read-replica-lag) and [choose a database](#/article/mongodb-or-postgresql).
- For a Node.js round, [trace the event loop](#/article/nodejs-event-loop), [limit concurrent requests](#/article/nodejs-concurrency), [cancel a slow fetch](#/article/nodejs-deadlines) and [find a listener leak](#/article/nodejs-memory-leaks).
- For a TypeScript round, [validate a webhook](#/article/typescript-runtime-validation), [model email delivery](#/article/typescript-job-states) and [preserve a generic return type](#/article/typescript-generic-keys).
- For a data engineering round, [review a 50 GB CSV import](#/article/streaming-csv-imports) and try [the importer's restart problem](#/article/streaming-csv-imports?section=try-parallel-batches). Then [plan a live migration](#/article/online-data-migration).

## Score what you said

Give yourself one point for each item you covered aloud in the chapter checklist. Each round has four points. Record the missing idea alongside the score so you know what to repeat.

For example, "Replica lag, 3/4. My fix helped the creator, but I forgot the friend who clicks the link on a different device." On your next attempt, start with that friend's request.
