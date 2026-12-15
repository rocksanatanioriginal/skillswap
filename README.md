# SkillSwap

Peer teaching with time credits · PSP

[Open the live exam demo](https://rocksanatanioriginal.github.io/skillswap/)

## Portfolio branch

The booking engine in `src/model.mts` uses strict TypeScript. Run `npm install` and `npm test` to compile it to `model.mjs` and run the tests. The generated module is included so a static host can run it directly. Edit the TypeScript source and rebuild when changing the rules.

This branch also checks both calendars across roles. A student teaching a session cannot take another lesson at the same time, and a mentor cannot be booked for overlapping offers. The live demo uses the main branch.

## Run locally

From this folder, run `python3 -m http.server 8080 --bind 127.0.0.1` and open http://127.0.0.1:8080. The app uses browser JavaScript modules, CSS and localStorage. There are no dependencies to install. Run `node --test model.test.mjs` with Node 20 or newer to check the rules.

## Submission note

- **Features** — Search 12 skill offers by title or mentor, combine category and level filters, sort by price or rating and book available slots. Switch demo members to inspect wallets, cancel bookings, create offers, complete sessions and rate them. Reset demo data to generate a fresh schedule.
- **AI tools** — ChatGPT/Codex for implementation and testing, Antigravity for interface development.
- **Limitations** — Demo members share data within one browser profile and origin. Other devices and private windows start separate demos. Session times use the device clock. The sample slots age in real time. Resetting removes local changes and creates a fresh week of slots.

## Demo walkthrough

1. Start as Shresth Kumar with 10 credits. Book the first available Figma slot for 3. Check the booking ID in My Sessions and the debit in Wallet. The balance is 7.
2. Try Shresth's own Python offer. Try Probability Essentials at the same time as Figma. Check that both actions are blocked. Book two more non-overlapping sessions and try a fourth.
3. Switch to Maya Rao. Her two bookings leave 4 credits. Try the 5-credit React offer. Then cancel Python within two hours of its start for 1 credit and Public Speaking at least two hours ahead for 3. The final balance is 8. Check both slots in Marketplace.
4. Switch to Leena Das. In Mentor Desk complete Kabir's already-started Figma session. Her wallet receives 3 credits. Switch to Kabir Sen and rate that session once. Refresh to verify the rating and history.
5. Create an offer with a future time under Mentor Desk. Switch members to find it in Marketplace. Reset the demo to repeat these examples.

## Rules

Each member starts with 10 credits. Wallet balance equals 10 plus signed ledger entries. Booking immediately debits the learner. Only completion credits the mentor. A cancellation records the full cost at least two hours before the start, otherwise half rounded down. The specification leaves the retained late fee unassigned, so it stays out of member wallets. Session intervals can touch at their endpoints. A booked session counts toward the three-booking limit until cancelled or completed.

The model in `src/model.mts` checks each action against the current member, session status and time. Seeded ratings represent earlier feedback. New ratings count once per completed session.
