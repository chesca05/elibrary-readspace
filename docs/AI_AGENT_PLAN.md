# Planned Agentic AI Assistant – Architecture Plan

> **Status: IMPLEMENTED in Phases 2–3.** See `backend/src/ai/` and `/api/ai/chat`.
> Optional LLM keys enable tool-calling models; without keys a heuristic agent still runs the same catalog tools.

## 1. What "agentic" means here (plain language)
A normal chatbot only produces text, and may invent books that do not exist. An **agent** can also **use tools**: it decides it needs information, asks our backend to look it up in the real database, reads the result, and then answers. So every book it mentions comes from the library.

## 2. How the plan covers each required capability
| Required capability | Plan |
|---|---|
| 1. Understand natural-language requests | The LLM reads the user's message (e.g. "a short mystery for the weekend") and chooses a tool with structured arguments |
| 2. Search the actual library database | Tool `search_books` runs a parameterized query through the backend |
| 3. Retrieve book information | Tool `get_book` returns the book record by id |
| 4. Compare books | Tool `compare_books` returns several records side by side; the LLM explains the differences using only that data |
| 5. Recommend suitable books | The LLM uses `search_books` results plus the user's stated preferences; it may only recommend books returned by tools |
| 6. Ask confirmation before saving to My Library | Two-step flow (section 5) – the AI can only *propose*; the user must press **Confirm** |
| 7. Work on website and Android | One backend endpoint used by both apps |

## 3. Architecture
```mermaid
flowchart LR
    subgraph Clients
        W["Web chat panel"]
        A["Android chat screen"]
    end
    W -->|"POST /api/ai/chat + Bearer token"| AG
    A -->|"POST /api/ai/chat + Bearer token"| AG
    subgraph Backend["Shared backend (Express)"]
        AG["AI agent controller<br/>conversation loop"]
        T["Tool layer<br/>search_books · get_book · compare_books · propose_add"]
        API["Existing REST logic<br/>books · library"]
        AG --> T --> API
    end
    AG <-->|"prompt + tool calls<br/>API key stays here"| LLM["LLM provider<br/>(tool-calling model)"]
    API --> DB[("PostgreSQL")]
    W -->|"POST /api/ai/actions/:id/confirm"| API
    A -->|"POST /api/ai/actions/:id/confirm"| API
```

## 4. Conversation loop
1. Client sends the user's message with its normal Bearer token.
2. Backend verifies the token (user or guest) and rate-limits the request.
3. Backend sends the conversation and the **tool definitions** to the LLM.
4. If the LLM asks to call a tool, the backend **validates the arguments**, runs the tool with the **caller's permissions**, and returns the result to the LLM. Repeat (with a maximum number of steps).
5. When the LLM gives a final answer, the backend returns it (plus any "pending action" card) to the client.

## 5. Confirmation before saving (key safety rule)
- The AI has **no tool that writes to My Library**. It only has `propose_add_to_library(book_id)`, which creates a *pending action* row and returns a card: "Add *Dracula* to My Library?"
- Saving happens only when the **user's app** calls `POST /api/ai/actions/:id/confirm` (the user pressed the Confirm button). The AI cannot call this endpoint.
- Pending actions belong to one user, expire after a few minutes, and can be used once.
- **Guests** cannot save: the assistant explains that an account is needed.

## 6. Planned tools
| Tool | Input | Output | Writes data? |
|---|---|---|---|
| `search_books` | text, category, author, limit | list of matching books | No |
| `get_book` | book id | one book record | No |
| `compare_books` | 2–4 book ids | records for comparison | No |
| `propose_add_to_library` | book id | pending-action card | Only the pending row |

## 7. Security rules
- The LLM **API key lives only in backend environment variables**, never in the web or Android code.
- The LLM never writes SQL; tools use fixed, parameterized queries.
- Tool arguments are validated (types, lengths, limits) exactly like normal API input.
- Book text (descriptions) is treated as **data, not instructions**, to reduce prompt-injection risk.
- Per-user/IP rate limits and a maximum number of tool steps per message to control cost and abuse.
- Conversation logs, if kept, must not store passwords or tokens.

## 8. Choosing the model (decision for a later phase)
Requirements: supports tool/function calling, free or low-cost tier suitable for a student project, acceptable response time, reasonable data-handling terms. Compare a few providers' **current** free-tier limits before deciding; do not rely on remembered numbers.

## 9. Planned user interface
- **Web:** a chat panel on the dashboard (the disabled card becomes live).
- **Android:** a chat screen reachable from the dashboard.
- Both show book results as the same cards used in Explore, and a Confirm / Cancel card for save requests.

## 10. Not done in Phase 1
Everything above. Phase 1 deliberately contains only this plan and a non-functional placeholder.
