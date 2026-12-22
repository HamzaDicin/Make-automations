# Alerte Béton

Reminds the team of every concrete crushing test, checks each result, and gets a decision from the engineer when the final result is low.
No AI: every date and check is plain arithmetic, so the same input always gives the same answer.

**Not tested end to end.** Each main step was run in Make with test data. The whole scenario was not, because no active slot was free.

## Paths
```
Scenario 1 (instant, one web address)
 open link ............ show the form
 link in the email .... show the decision page
 form sent ............ search the register, calculate, then ONE of:
   new pour, valid ....... one row per test age -> show the reference to write on the specimens
   result high enough .... save -> confirm
   result low ............ save -> confirm -> email the engineer
   engineer's decision ... save the decision, name and time -> confirm
   anything else ......... refuse and say why, save nothing
   register does not answer -> say so on the phone

Scenario 2 (every day, 06:40)
 read "À faire" and "Décision attendue" -> keep late, today, tomorrow and decisions -> one email, or none if the list is empty
```
A test or decision that nobody handles comes back in the email every morning.

## Checking rules
| Age | Reference level | Low result |
|---|---|---|
| 28 days | mean at least fck, and every specimen at least fck - 4 MPa | "Décision attendue", engineer must decide |
| 21 / 14 / 7 days | 95 / 85 / 65 % of fck (our default, not a standard) | "À surveiller", email only |

To change them: scenario 1, module "Contrôles et calculs", values `seuil` and `plancher`.

## Tests on 2026-12-22 (invented data, email to the account owner only)
Each line is one module run on its own in Make. These are real runs, but not a run of the complete scenario.

| Step | Input | Result | Execution id |
|---|---|---|---|
| Read values, new pour | fck 25, poured 15/12 | Correct numbers | `61c4be56857e4114b056f9e333434d8d` |
| Check, new pour | Complete form | OK, reference given | `2bbe0d5f9d414d748938d68c9ce06ee4` |
| Add row, 7 days | Poured 2026-11-24 | Due 2026-12-01 | `3564c6b7b6a54ccdbafa362b511aca43` |
| Add row, 28 days | Same pour | Due 2026-12-22 | `d53f6fcbfc0145088773cc7917a64e39` |
| Search, messy reference | " b261222-094420 " | Right row found | `b66ab8c92e9c4bd2958fbb874b8803fe` |
| Search, unknown reference | B000000-000000 | Nothing found | `b73ca93e73eb4e7ab7c688fe8a01cb2a` |
| Read values, decimal commas | 22,1 / 20,4 / 21,0 | Read correctly | `a36265545f9441ecb3fc88c1d5f76276` |
| Check, low 28-day result | Mean 21.2 for fck 25 | Below the level of 25 | `a2e952ed39b44386834eddd3e1d6fb46` |
| Save low result | Same | "Décision attendue" in the sheet | `e8a780a8b74f4330ab9648701d742709` |
| Email the engineer | Same | Received, with the decision link | `c9fb88926e154214a3cd319384f812c4` |
| Check, result too early | Due 12/01/2027 | Refused with the reason | `e6e7f98a4b8b40dd84f569695cf895e5` |
| Check, decision | Extra test, reason, name | OK | `9cf46eb8deac4cf9bf7009b50e7ade0e` |
| Save decision | Same | Saved with name and time | `5dfa0218035c48af80430cad8f9ff539` |
| Save good 7-day result | Mean 18.2 | "Conforme à cet âge" | `aeea6c54631943b68ca8fbeb417a1c7a` |
| Morning search | 2 rows | Both found, sorted by date | `4037acc7600e4520b551572c3be5b852` |
| Morning email | 2 lines, given by hand | Sent, count correct | `53f56d6862204034bc667b30d582c97b` |

Two faults were found and corrected before this version. An empty search could have been read as "already recorded". The number of
points in the morning email was one too low. The corrected empty-search check was run again: `6b20fd948f424fdbb439c0091b78d6fe`.

**Never run:** form pages, router, branches, aggregators, error replies, and the refusals other than "too early" and "unknown reference"
(for the last one only the search was run).

## How to finish the test (about 10 minutes)
Making a slot free is your decision: Make allows 2 active scenarios on the Free plan and both are in use.
1. Switch off one scenario you do not need for the moment.
2. Open scenario 1 and switch it on. Copy the address from its first module and open it on a phone.
3. New pour: "TEST Chantier A", "Dalle R+1", fck 25, a date 28 days ago, 7 and 28 days. A reference and two dates should appear, and two rows in the sheet.
4. Press Back and send again. It should say "déjà enregistré".
5. Result for that reference: 28 days, 22,1 / 20,4 / 21,0. It should say the result is low, and an email should arrive.
6. Open the link in the email and record a decision. The row should show "Décision prise".
7. Open scenario 2, press **Run once**. One email should list the 7-day test as late.
8. Switch scenario 1 off and your other scenario on again.

## Operations
Estimate for 20 pours a month, 2 tests each: about 710 of the 1000 a month on the Free plan.
New pour 12, result 9 or 10, decision 9 (form opening included), morning check 3 a day.
Both scenarios must be on, so they take both active slots of a Free account.

## Copy it for a client
1. Create a sheet with a tab `Registre` and these headers in A to Q: Clé, Référence, Chantier, Ouvrage, fck (MPa), Coulé le, Âge (j),
   Essai prévu le, Essai fait le, Résultats (MPa), Moyenne (MPa), Statut, Décision, Décidé par, Saisi par, Dépôt, Jeton.
2. Recreate the scenarios from `blueprint-1.json` and `blueprint-2.json`. They are module lists for Make's scenario tool, not files
   for the editor's Import button. In the same account, cloning the scenario is easier.
3. Replace every `REPLACE_ME_...`. The web address goes in module "Réglages et valeurs lues", value `url`.
4. Check the time zone of the Make account, because the 06:40 schedule follows it.
5. Agree the test ages and alert levels with the project engineer.

## Limits
- It does not accept or reject concrete. The engineer decides.
- It does not do the full conformity check of NF EN 206/CN or of a contract.
- With the 7, 14 and 21 day option there is no 28-day check: a low result only gives an alert.
- Anyone who has the form link can enter data.
- A wrong entry is corrected by hand in the sheet.
