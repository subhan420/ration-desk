# Plan: Families

- Spec: specs/01-families/spec.md

## 1. Approach
Implement validation and status calculation in the existing `lib/ration-desk.ts` contract. Keep a private data object inside each desk instance, and return results without UI side effects. Build the family form/list as a client page, loading and saving serialized desk data in `localStorage` from effects to avoid server/client hydration differences.

## 2. Files
| File | New or changed | What it does |
|---|---|---|
| `lib/ration-desk.ts` | Changed | Implements CNIC masking, desk construction, family validation, lookup, and serialization contract. |
| `app/page.tsx`, `app/globals.css` | Changed | Family registration form, status feedback, masked family list, responsive styling. |
| `tests/01-families.test.ts` | New | Rule-labeled tests for R1-R10, invalid mutation safety, and desk isolation. |

## 3. Data
Persist only the contract's serializable desk data. For this feature it contains the registered family records in registration order; stock starts empty for later features.

```json
{
  "families": [
    {
      "name": "Sample Family",
      "cnic": "42101-1234567-1",
      "phone": "03001234567",
      "area": "Orangi",
      "members": 4,
      "income": 20000,
      "status": "eligible"
    }
  ]
}
```

## 4. Functions
| Function | Input | Output | Rules |
|---|---|---|---|
| `maskCnic` | CNIC string | Masked CNIC string | R9 |
| `createRationDesk` | Optional saved desk data | Isolated desk instance | R7, R10 |
| `registerFamily` | `FamilyInput` | Status result or clear failure | R1-R8, R10 |
| `getFamily` | CNIC string | Family or undefined | R7 |
| `getData` | None | Serializable desk data | R10 |

## 5. Screens
- Home page presents a family registration form with name, CNIC, phone, area, members, and monthly income fields.
- Successful registration shows the eligibility status and adds a list row with name, masked CNIC, area, member count, and status.
- Failed registration shows a plain-language error and leaves the list unchanged.

## 6. Test plan
| Test name | Checks criterion | Test file |
|---|---|---|
| Rule-labeled validation, status thresholds, duplicate, masking, and mutation tests | R1-R10 | `tests/01-families.test.ts` |
| Desk restoration and isolation checks | R7, R10 | `tests/01-families.test.ts` |

## 7. Risks
- Malformed or older saved browser data could fail to restore; validate the saved shape and fall back to a fresh desk without crashing.
- Browser storage is unavailable during server rendering; access it only inside client effects and event handlers.
- Confirm the three recorded input-format questions with the lead before marking the spec checked or done.
