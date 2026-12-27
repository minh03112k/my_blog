{
  "slug": "backend-in-practice",
  "title": "Backend system design in practice",
  "description": "Follow one workshop registration from a short link to a database migration. Experiment with link expiry, replica lag and the Node.js event loop.",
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

A workshop opens for registration on Monday. The organizer prints a short link on a poster, sends a second link by email and changes a question after the first answers arrive. Months later, the team needs to move every registration to a new database.

Each chapter takes one decision from that story. Try predicting the outcome before moving a slider or opening an answer. If you're practicing for an interview, say which requirement would change your design.

Start with [the two short links](#/article/designing-short-links), or jump to [the 50 GB import](#/article/streaming-csv-imports) if you're working on a data pipeline.
