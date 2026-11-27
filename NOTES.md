# Tech Debt

## Enum refactor for Order fields

- **Where:** `backend/src/main/java/com/shreejal/exchange/model/Order.java` — `side`, `orderType`, `timeInForce`, and `status` are currently `String` fields.
- **Why deferred:** Refactoring them touches `MatchingEngine`, `OrderService`, `OrderTransactionService`, and status comparisons. Doing this during Day 6 could complicate REST API debugging.
- **When:** After Day 6 curl tests pass, before Day 7, or later at your discretion.
- **Risk if never done:** Typos in status strings compile successfully, and there is no single source of truth for valid persisted values.

