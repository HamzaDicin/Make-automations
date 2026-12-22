# Process

## Today (general practice; confirm with each client)
1. Concrete is poured. The technician makes specimens and marks them.
2. The specimens cure, then go to the laboratory.
3. They are crushed at fixed ages: 7 and 28 days, or 7, 14 and 21 days in the World Bank profile for Djibouti.
4. The laboratory gives a strength in MPa for each specimen.
5. The engineer compares it with the required strength, fck.
6. If it is low, the engineer decides: accept with a reason, do further tests such as cores, or strengthen or demolish.

## Cases the automation must cover
| Case | Expected |
|---|---|
| New pour, complete | One row per test age, dates worked out |
| New pour, missing or impossible data | Refused, with the reason |
| Same form sent twice | Second one refused, nothing added |
| Result for an unknown reference | Refused |
| Result entered twice | Second one refused, first one kept |
| Result dated before the planned day | Refused: it is not a result at that age |
| Result late | Accepted, real date recorded |
| Early-age result high enough | Status "Conforme à cet âge" |
| Early-age result low | Status "À surveiller", engineer emailed |
| Final result at or above fck | Status "Résistance atteinte" |
| Final result low | Status "Décision attendue", engineer emailed |
| Engineer's decision | Recorded with name and reason; a second one is refused |
| Register cannot be written | The technician sees it at once |
| Test today, tomorrow, late, or decision waiting | Morning email, repeated until done |

## Checking rules
- **28 days and over:** a decision is asked for if the mean is below fck, or if one specimen is below fck - 4 MPa.
  This is stricter than the single-result rule in NF EN 206/CN (each result at least fck - 4). It does not replace the full
  conformity check of the standard or the contract.
- **Before 28 days:** alert only. Levels chosen by us, to be set by the project engineer: 65 % of fck from 7 days, 85 % from 14 days,
  95 % from 21 days. They do not come from a standard.
- fck must be entered for the same specimen shape that is crushed (cylinder or cube).
- The automation never accepts or rejects concrete. The engineer does.
