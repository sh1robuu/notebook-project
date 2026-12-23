# N06 local follow-up, 23 December 2026

Two local runs met the S13 two-second p95 target for teacher visibility after the final room acknowledgement. Slow command acknowledgements remain a release risk. This check does not establish hosted capacity or end-to-end responsiveness.

| Run | Quiz visibility p95 | Prediction visibility p95 | Quiz acknowledgement p95 | Prediction acknowledgement p95 |
| --- | ---: | ---: | ---: | ---: |
| 1 | 983 ms | 1,068 ms | 11,823 ms | 14,549 ms |
| 2 | 940 ms | 1,175 ms | 11,483 ms | 24,998 ms |

Each run used 20 rooms with 60 learners, 1,220 loopback SSE streams, 1,200 simultaneous commands per activity and a simulated 100 ms REST round trip. Visibility samples cover 20 final teacher projections per activity. Both runs reconnected 60 learners with zero unexpected closures. The second run also verified that a removed participant received an authorization event without receiving the removal revision while a peer received that revision.

The server groups participant polls by room over 100 ms. Each repeatable-read transaction verifies session hash, participant ID, room, expiration, revocation and active membership before sharing revision-only replay by cursor. Only the internal roster lookup uses owner scope. Initial subscriptions and teacher polls retain their independent checks. The process limits simultaneous quiz and prediction writes to reserve database connections. A live stream supplies a scheduling hint for serializing same-room writes. Every command still authenticates independently. Queueing moves part of the wait outside the database pool.

Reproduce with `node --env-file=<isolated-loopback-env> tests/performance/local-load.mjs`. The runs used Node 24.19.0, PostgreSQL 18.6 on a separate local cluster at port 55486, a 12-client application pool, and temporary synthetic databases. Fastify injection bypasses the hosted network. See [the second run](n06-local-load.json).
