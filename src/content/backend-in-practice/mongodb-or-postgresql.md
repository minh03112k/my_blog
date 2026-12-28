{
  "slug": "mongodb-or-postgresql",
  "title": "Choose MongoDB or PostgreSQL for a form builder",
  "description": "Data modeling interview · Commit to a database, sketch the records and explain what would change your choice.",
  "category": "Backend & Data",
  "tags": [
    "MongoDB",
    "PostgreSQL",
    "Data modeling",
    "Interview preparation"
  ],
  "date": "2026-12-28",
  "kind": "article",
  "chapter": {
    "parent": "backend-in-practice",
    "order": 3,
    "section": "System design and databases"
  }
}
---

## Your 90-second answer

> Organizers design their own forms. Questions can change after people submit answers. We need fast form loads and a list of recent responses for each version. Which database would you choose?

Pick one database under a stated assumption. Describe one read, one write and one requirement that would lead you to reconsider.

[I'd ask whether most requests load one complete form or combine responses with ticket and attendee records. Assuming we usually load one form, I'd start with MongoDB. I'd embed the bounded list of questions in an immutable version document. Each submission would reference that version so old answers keep their meaning. I'd keep submissions in a separate collection because they grow independently. For the latest responses to one version, I'd index the version ID, submission time and a tie breaker. If cross-workshop reporting dominates and we already run PostgreSQL for tickets, I'd favor PostgreSQL with foreign keys and JSONB.](#check-answer)

[Jump to the interactive diagram](#/article/mongodb-or-postgresql?section=interactive-diagram)

## Interview follow-ups

### Change the inbox query

You indexed responses by version. Now the organizer wants the newest 20 responses across all versions of one form. What changes?

[An index starting with version ID groups results by version. I'd store a stable form ID on each response as well. The server would derive it from the validated version. I'd index form ID followed by descending submission time and response ID, then check the query plan. Existing responses would need the new field populated before switching the inbox.](#check-answer)

### Test the model with an edit

A visitor loads version 3 and enters 4 for the number of workshops attended. Before they submit, the organizer publishes version 4 asking how many guests they will bring. The product accepts responses to older versions for ten minutes. Which version should the server use?

[Validate against version 3 and store its ID if the grace period still applies. Otherwise ask the visitor to reload. Treating the response as version 4 could turn an attendance history into a guest count.](#check-answer)

## Score your answer out of four

- I chose a database and stated the workload behind that choice.
- I separated the bounded question list from the growing response history.
- I preserved the question each attendee actually answered.
- I matched the index order to a specific filter and sort.

**Try again in 30 seconds.** Make the strongest case for the other database using the same product requirements.

## Interactive diagram

An attendee answered 4 in version 3. Choose which form the report loads to interpret that number.

[Explore the diagram](#form-version)

## Worked example

An attendee answered "4" on Monday. On Tuesday the organizer changes the question from "How many workshops have you attended?" to "How many guests are you bringing?" By Friday the catering report counts four extra guests.

The database stored the answer perfectly. We lost the question it belonged to.

## Write down the reads before picking a database

Opening the form needs all the questions in display order, their labels and their validation rules. A submission needs the exact version the visitor saw. The organizer's inbox needs the latest 20 submissions for a selected version, even if the workshop has collected 80,000.

These reads suggest two different lifetimes. A published form version stays fixed. Submissions keep arriving. We can give every published version a permanent ID and save that ID with each response. Editing a published question creates a new version. If the question changes meaning, give it a new question ID too.

## Model the page in MongoDB

A form builder is a good fit for documents when the common operation loads one complete form. A rating can carry a maximum value while a choice can carry a list of options. The renderer needs both in the same request. Here is a small published version.

```json
{
  "_id": "workshop-v3",
  "formId": "workshop",
  "questions": [
    {
      "id": "visits",
      "type": "integer",
      "label": "How many workshops have you attended?",
      "min": 0
    },
    {
      "id": "session",
      "type": "choice",
      "label": "Which session will you attend?",
      "options": ["Morning", "Evening"]
    }
  ]
}
```

We **embed** the questions because the editor limits their number and the page reads them together. A submission lives in a separate collection and **references** the published version by ID.

```json
{
  "_id": "response-81",
  "versionId": "workshop-v3",
  "submittedAt": "2026-12-21T09:00:00Z",
  "answers": {
    "visits": 4,
    "session": "Morning"
  }
}
```

This JSON shows the timestamp as text. In MongoDB we can store it as a BSON date. For an inbox scoped to one version, the following shell example uses the response ID to break ties when two submissions share a timestamp.

```js
db.responses.createIndex({ versionId: 1, submittedAt: -1, _id: -1 })

db.responses.find({ versionId: "workshop-v3" })
  .sort({ submittedAt: -1, _id: -1 })
  .limit(20)
```

Putting every response inside the form would make a single document grow with every signup. Separate responses let the inbox read a page at a time. MongoDB's [data modeling guide](https://www.mongodb.com/docs/manual/data-modeling/best-practices/) explains how access patterns and growth affect this choice.

## Model the same rule in PostgreSQL

Suppose most of the work involves matching attendees to workshops, checking ticket purchases and reporting across organizers. I'd start with PostgreSQL. Shared IDs give the reports stable join keys, and a foreign key can prevent a response from referencing a missing version.

```sql
CREATE TABLE form_versions (
  id text PRIMARY KEY,
  form_id text NOT NULL,
  questions jsonb NOT NULL
);

CREATE TABLE responses (
  id text PRIMARY KEY,
  version_id text NOT NULL REFERENCES form_versions(id),
  submitted_at timestamptz NOT NULL,
  answers jsonb NOT NULL
);
```

The [jsonb columns](https://www.postgresql.org/docs/current/datatype-json.html) keep the variable parts flexible. If every report groups by session, we could give session its own typed column and index. A database that already runs the ticketing system may be enough for the whole product.

In either design the server must load the submitted version, confirm it belongs to the form and check each answer against that version's rules. A foreign key alone can't tell whether "Evening" is a valid option. Keep old versions readable for as long as their responses matter.
