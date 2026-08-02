# Business Scenarios

Queue number assignment after payment. Order creation and payment are simulated (no real gateway).

Every scenario should eventually be covered by automated tests.

---

# Scenario 1 - No Number Before Payment

## Flow

1. `POST /orders` with `store_id`
2. Order exists with `status = pending_payment`
3. `queue_number` is `null`

## Expected

No queue number until payment is confirmed.

---

# Scenario 2 - Number After Payment

## Setup

Store 1, empty queue for today.

## Flow

1. Create order A
2. `POST /orders/A/pay` with `payment_id = pay-a`

## Expected

| Field | Value |
|-------|-------|
| status | paid |
| queue_number | 1 |
| queue_day | today (store local date) |

Worker (Instance X) assigns the number asynchronously after pay enqueues the job.

---

# Scenario 3 - Sequential Numbers

## Setup

Store 1.

## Flow

1. Create orders A, B, C (one after another)
2. Pay A, then B, then C (sequential pays)

## Expected

| Order | queue_number |
|-------|-------------:|
| A | 1 |
| B | 2 |
| C | 3 |

---

# Scenario 4 - Duplicate Payment (Idempotency)

## Flow

1. Create order A
2. Pay with `payment_id = pay-x` (twice, same id)

## Expected

- Order A gets exactly one queue number
- Second pay returns success with same number (no second `INCR`)
- Counter not incremented twice for one order

---

# Scenario 5 - Pay Before Create (Invalid)

## Flow

`POST /orders/99999/pay`

## Expected

404. No counter change.

---

# Scenario 6 - Double Pay Different Payment IDs

## Flow

1. Create order A
2. Pay with `payment_id = pay-1`
3. Pay same order with `payment_id = pay-2`

## Expected

- First pay assigns number
- Second pay rejected (409) or no-op; order keeps first number only
- Counter incremented once

---

# Race 1 - N Orders Pay at Once

## Setup

Store 1. Create N orders (e.g. N = 1000). All unpaid.

## Flow

Fire N pay requests concurrently (different `payment_id`, different orders).

## Expected

- All N orders get a queue number
- Numbers are exactly `1..N` (order of assignment may vary)
- `COUNT(DISTINCT queue_number) = N`
- No duplicate numbers for the same store and day

---

# Race 2 - Same Order, Concurrent Duplicate Pays

## Setup

One order A.

## Flow

100 concurrent pays with the **same** `payment_id`.

## Expected

- One queue number assigned
- Counter incremented once
- All responses consistent (same number or idempotent success)

---

# Race 3 - Multiple Workers

## Setup

Run 2+ worker processes (Instance X). Store 1. N orders.

## Flow

Concurrent pays enqueue N jobs. Workers compete.

## Expected

Same as Race 1: N unique numbers, no duplicates.

---

# Invariants

1. `pending_payment` orders have `queue_number IS NULL`
2. `paid` orders have exactly one `queue_number` per store/day
3. Redis `INCR store:{id}:queue:{YYYY-MM-DD}` is the source of the next integer
4. MySQL `UNIQUE(store_id, queue_day, queue_number)` must never be violated
5. `payment_id` is unique globally (or per store) for idempotency

---

# Out of Scope (v1)

- Real payment providers
- Pickup vs delivery
- Per-store timezone edge cases (use UTC date or fixed TZ in v1)
- SQS (Redis list is enough for KISS)
