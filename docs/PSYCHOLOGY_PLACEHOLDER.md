# The psychology placeholder

For the psychology team. You do not need to be a programmer to read this.

**There is no personality model yet.** Whenever a resident faces a choice, the game asks one function, `decide()`. Today it always answers "do what you would have done anyway".

## What `decide()` receives

1. **Who is deciding:** the resident's profile, plus their entry in `content/psychology/residents.json`. It has one placeholder entry per resident, with no traits.
2. **The situation:** which choice it is, a few facts, and the default answer.
3. **A seeded random number source**, so that any randomness is repeatable.

## What it returns

A yes or no, and where the answer came from (`default` today, `model` later).

## The five choices

| Situation | Question | Facts given | Default | Effect of "no" | Where in the code |
|---|---|---|---|---|---|
| `chopeSeat` | Reserve this seat with a tissue packet? | seat | yes | Goes straight to the food queue | `src/sim/places/hawker.ts` |
| `respectChope` | Leave this reserved seat alone? | seat, who reserved it | yes | Takes the seat | `src/sim/places/hawker.ts` |
| `joinQueue` | Join the queue at this stall? | stall, queue length | yes | Skips the meal | `src/sim/places/hawker.ts` |
| `startChatter` | Start chatting with this neighbour? | the other resident | yes in about 15% of chances | No chat | `src/sim/chatter.ts` |
| `seekShelter` | Move under cover from the rain? | weather | yes | Stays out, and is asked again each game minute | `src/sim/residents/behaviour.ts` |

**One limit to know:** `chopeSeat` is only asked when the resident's schedule already says they chope. A model can stop them, but cannot make someone else start. Changing that means changing the sim, not only `decide()`.

## Examples

- Auntie finds a tissue packet on the last free seat. `respectChope` is asked. "Yes": she looks for another seat.
- The stall has eight people waiting. `joinQueue` is asked with queue length 8. A future model might answer "no" for an impatient resident.

## Plugging in a model later

1. Fill in the `traits` of each entry in `content/psychology/residents.json`: `{ "id": "...", "traits": {}, "notes": "..." }`.
2. Change the body of `decide()` in `src/sim/psychology.ts` to read those traits.
3. Use only the random source passed in, or runs stop being repeatable.
4. To see every decision: `npm run sim:headless -- --seed 42 --days 2 --decisions`.

## Comparing many runs

`npm run sim:research -- --seeds 20 --days 7` runs the city once per seed and writes
`out/research.csv`, which opens in any spreadsheet. Each row is one run.

- The totals: meals, choped seats respected or ignored, trays returned, rain shelters, MRT trips,
  small talk and so on.
- For each of the five choices, `asked_<choice>` is how often a resident faced it and
  `yes_<choice>` how often they said yes.

To compare a model with today's behaviour, run the same seeds before and after changing
`decide()` and compare the two files.

Today's placeholder always follows the schedule, so different seeds differ very little: meals and
chopes come out the same, and mostly the small talk changes. Differences between residents will
only appear once a model reads their traits.

