# Publishing Clarity to the Microsoft Store

Listed as **Clarity Waves** (Store ID `9PDBK9WKN25G`). The identity values are already in `desktop/package.json`.

## Steps

1. Register as an individual developer at <https://storedeveloper.microsoft.com>.
2. In Partner Center, create the app and reserve its name.
3. Open the app's **Product identity** page and copy these into `build.appx` in `desktop/package.json`:

   | Partner Center | `desktop/package.json` |
   | --- | --- |
   | Package/Identity/Name | `identityName` |
   | Package/Identity/Publisher | `publisher` |
   | Package/Properties/PublisherDisplayName | `publisherDisplayName` |

   If the reserved name is not "Clarity", set `displayName` to the reserved name.
4. Run the **Release** workflow (GitHub → Actions → Run workflow) and download the `clarity-store-package` artifact.
5. Upload the `.appx` in the submission, fill in the listing below and submit.

Each new submission needs a higher version: `node scripts/set-version.cjs <version>`.

## Automatic Store updates

Once the first version is live in the Store, a release can submit itself. Microsoft still reviews each submission.

1. In Partner Center, open **Account settings → User management → Microsoft Entra applications**, add an application and give it the **Manager** role. Your account needs an associated Microsoft Entra tenant.
2. In GitHub, open **Settings → Secrets and variables → Actions** and add these secrets:
   `AZURE_AD_TENANT_ID`, `AZURE_AD_APPLICATION_CLIENT_ID`, `AZURE_AD_APPLICATION_SECRET`, `SELLER_ID`.
3. On the same page, under **Variables**, add `STORE_PUBLISH` with the value `true`.

A submission replaces any unsent draft in Partner Center, so don't leave listing edits there unsubmitted. The client secret expires; renew it before then.

## Listing

**Category:** Productivity

**Short description**

Plan long-term goals, then focus on them one time-boxed wave at a time.

**Description**

Clarity is a calm planner for one person. Write down where you want to go, break it into tasks, and work on a focused slice of it at a time.

- Long-term goals as formatted text, with a drawing board for each goal
- Tasks grouped into colour-coded categories, with status and progress
- Waves: date ranges that hold the tasks you are working on now
- Timeline, notes and charts to see how you are doing
- Automatic backups with a history you can go back to, plus export and import
- Light and dark themes

No account and no sign-in. Your plans stay on your device.

**Search terms:** planner, goals, tasks, productivity, rolling wave, focus, roadmap

**Screenshots:** the images in `store/screenshots/`. To retake them: `npm run build`, then `node store/screenshots.cjs`.

**Privacy policy URL:** <https://github.com/mrajkishor/Clarity/blob/main/PRIVACY.md>

**Age rating:** answer the questionnaire; the app has no user-to-user features, purchases or ads.

## Notes for certification

The package declares `runFullTrust` because it is an Electron desktop app. It uses it to run, and to read and write backup files in the user's Documents folder.

No account is needed to test the app.

## Before switching from the `.exe` version

Export your data in the old app, then import it in the Store version.
