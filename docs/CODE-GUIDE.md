# Code guide — JUST Smart Support GP2

This guide shows where to look when studying the project for the defence. It describes the existing implementation, not new functionality.

| File | What it does |
|---|---|
| `Start-JUST.cmd` and `server/start-local.js` | Starts the local application and checks the Ollama service and model. |
| `public/app.js`, `public/gp2-ui.js` | The Arabic/English pages and user interactions. |
| `server/app.js`, `server/security.js` | HTTP endpoints, login, JWT checks and access rules. |
| `server/ticket-service.js` | Ticket creation, reassignment, status and event history. |
| `server/intelligence.js` | Text normalization, classifier, similarity and priority logic. |
| `server/gp2.js` | Similar incidents, FAQ suggestions, dashboard and deadline processing. |
| `server/db.js`, `server/gp2-schema.js` | Database access and schema changes. |
| `server/dataset.js`, `ml/` | Research contribution workflow, model training and experiment evidence. |

## How a request moves through the system

1. The student signs in and receives a signed JWT in an HttpOnly cookie.
2. The student writes the problem. The backend suggests a category and priority. The student can correct the category.
3. The request is assigned to a department. Uncertain classifications go to human review.
4. Staff can review similar requests and link them as a shared incident where appropriate.
5. Staff reply or change the status. The student can follow the ticket through the UI.

## What the AI parts mean

- **TF-IDF:** turns character groups from a description into numeric weights, so the system can compare or classify text.
- **SVM:** the trained classifier chosen using validation Macro-F1. Rules complement the model for service-specific routing.
- **Cosine similarity:** compares text vectors, helping staff find potentially related tickets. It is a similarity score, not a probability.
- **Ollama:** runs the small local `qwen2.5:1.5b` model for open questions and priority assessment. Known verified answers can be returned directly, without model generation.
- **MLflow:** keeps training run parameters and measured evaluation results. It is not required to start the website.

## Evidence to review before the defence

Read the [report](GP-2026-032_Report.pdf), [verification](VERIFICATION.md), [API](API.md), [database diagram](ER.md), and [submission checklist](SUBMISSION-CHECKLIST.md). The 143 local tests and five successful CI jobs refer to application revision `eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15`. The 98% result on batch B was obtained by re-testing the same 50 inspected cases, not a new independent field test. Make this distinction in the defence.

The report documents the team roles and assistance honestly. This guide is intended for study, not as proof that either student wrote every line.

