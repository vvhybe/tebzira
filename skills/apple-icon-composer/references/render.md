# Rendering with Apple's tools

Only Apple's renderer makes the Liquid Glass look. This file covers running it without a Mac (a GitHub-hosted macOS runner), with a Mac, and what comes back.

## Contents

- [The runner route](#the-runner-route)
- [What the workflow does](#what-the-workflow-does)
- [What comes back](#what-comes-back)
- [ictool](#ictool)
- [With a Mac](#with-a-mac)
- [Cost and time](#cost-and-time)
- [Traps](#traps)

## The runner route

1. Copy `assets/render-icon.yml` to the project's `.github/workflows/render-icon.yml`. Do not edit it beyond the `runs-on` line.
2. Commit the `.icon` bundle (it is the icon's source; keep it, for example, at `design/AppIcon.icon/`) and the workflow on a branch.
3. Push. Any push that touches `**/*.icon/**` or the workflow starts a run. To rerun without a change: `gh workflow run render-icon.yml --ref <branch>` (this needs the workflow on the default branch; until then, push an empty commit).
4. Wait: `gh run watch <id> --exit-status`.
5. Download: `gh run download <id> -n icon-renders -D <dir>`. Keep `<dir>` outside the project or ignore it in git.
6. Review with `scripts/sheet.mjs`, export with `scripts/web-icons.mjs`.

Pick the runner image by the file's keys:

| Image | Xcode, Icon Composer | Looks | Icon Composer 2 keys |
| --- | --- | --- | --- |
| `xcode-27` (default) | 27.1 (also 27.0, 27.2), Icon Composer 27.1 | 27 and 26 | rendered and compiled |
| `macos-26` | 26.6 (also 26.0 to 26.5), Icon Composer 1.6 | 26 only | "Could not open" the file; `actool` crashes |

Use `macos-26` only to prove an Icon Composer 1 file still builds with Xcode 26.

## What the workflow does

- Finds `ictool` through `xcode-select -p`: `<Xcode>/Contents/Applications/Icon Composer.app/Contents/Executables/ictool`.
- Renders every `.icon` in the repository, or the one named in the `icon` input.
- Renders each look the tool supports (`--design-generation 26|27`; tools without the flag render 26 only).
- Writes a maskable variant: every group scaled by `maskable_scale × 8/11` (default 0.8), rendered at 11/8 of the final size, so cropping the centre leaves a full-bleed square with no tile edge.
- Compiles the icon with `actool` for iOS 18 and later: a render does not prove Xcode accepts a file, a compile does. The job fails if it is rejected.
- Checks every PNG exists; it never trusts an exit status.
- Uploads everything as one artifact, `icon-renders`.

## What comes back

```text
icon-renders/<Name>/
  version.json                   the Icon Composer that rendered it
  review/27/Default.png …        1024 px: Default, Dark, TintedLight, TintedDark, ClearLight, ClearDark
  review/27/macOS.png, watchOS.png   when supported-platforms includes them
  review/26/…                    the same in the 26 look
  export/27/1024.png … 16.png    Default at 1024, 512, 192, 180, 48, 32, 16
  export/27/maskable-704.png, maskable-264.png
  export/26/…
  actool/log.txt, <Name>60x60@2x.png, <Name>76x76@2x~ipad.png
```

- Renders are 16-bit RGBA (TintedDark is 8-bit). `scripts/png.mjs` reads both.
- Every render is the rounded tile on a transparent canvas, with the rim lit. watchOS renders are a circle.
- `ictool` draws each size itself: a 180 px render is Apple's 180 px icon, not a downscale.
- The `actool` PNGs (120, 152) are Xcode's flat fallbacks for iOS 18 and earlier: full squares, corners filled, glass baked in. They show what Apple does when an icon must be a plain bitmap.

## ictool

```text
ictool <Name.icon> --export-image --output-file <out.png> --platform iOS|macOS|watchOS
       --rendition Default|Dark|TintedLight|TintedDark|ClearLight|ClearDark
       --width <px> --height <px> --scale <n> [--tint-color <0–1>] [--tint-strength <0–1>]
       [--design-generation 26|27]          (Icon Composer 27 only)
       [--light-angle <deg>]                (Icon Composer 1.6 only)
ictool --version                            {"bundle-version": "129", "short-bundle-version": "27.1"}
```

- No flag renders the newest look: Icon Composer 27.1 without `--design-generation` gives the 27 look.
- The positional form some scripts use (`--export-preview iOS Default 1024 1024 1 -45 out.png`) still works in 27.1 and gives the same image.
- Success prints `{ }`. Errors print one line ("Could not open …", "Unknown argument …") and exit 255. Still check the file: older reports say errors exited 0.
- Platforms are iOS, macOS and watchOS. There is no tvOS or visionOS rendition.

## With a Mac

- Xcode 27 includes Icon Composer: open the `.icon` in it to edit by hand, and use the same `ictool` path for renders.
- The standalone Icon Composer needs macOS Tahoe 26.4 or later; Xcode 27 needs Tahoe 26.6 or later.
- The same workflow steps run locally: the render loop is plain bash.
- A rented Mac (by the hour, usually with a 24-hour minimum) gives the same result plus the editor's live preview. Worth it only for long design sessions.

## Cost and time

- One run renders about 40 images per icon in about 80 seconds; the whole job takes 2–3 minutes.
- Public repositories: macOS minutes are free.
- Private repositories: macOS minutes are billed at a higher rate than Linux minutes and count against the plan's allowance. Batch changes; don't push every tweak.
- To keep unreleased art private, run the workflow in a private repository, or in a private scratch repository that holds only the `.icon`.
- Compare candidates in one run: give each its own `.icon` folder; the workflow renders every bundle it finds. Seen: two candidates took one minute of runner time.

## Traps

- **`xcrun --find ictool` returns a different tool** (`<Xcode>/Contents/Developer/usr/bin/ictool`). Use the path inside Icon Composer.app.
- **An Icon Composer 2 file on Xcode 26**: `ictool` says "Could not open" and `actool` crashes with "attempt to insert nil object". Render on `xcode-27`, and keep Icon Composer 2 keys out of icons for projects that still build with Xcode 26.
- **`bash -e` stops the loop at the first failed render.** The workflow runs without `-e` and checks each file.
- **macOS has bash 3.2**: no `mapfile`, no associative arrays; an empty array under `set -u` is an error.
- **Sandboxed agents**: `ictool` can fail with exit 255 inside an agent sandbox on a Mac. Run it in a normal shell.
- **Actions never start in an organisation's private repositories**: every run ends in `startup_failure`, with no jobs and "This run likely failed because of a workflow file issue", even for a valid file. Check another repository's runs (`gh run list -R <org>/<repo>`): if they fail the same way, the organisation's billing or Actions settings are the cause, and only its owner can change them. Meanwhile, with the owner's agreement, render in a private repository where Actions do run (a scratch repository on a personal account, holding only the `.icon` bundles and the workflow), and delete it after.
- **The artifact expires** (90 days by default). Commit the exported icons, not the artifact.
- **Downscaling a render blurs the rim.** Render each size instead; the workflow already does.

## Sources

- Runner images: https://github.com/actions/runner-images (`macos-26` and `xcode-27-arm64` READMEs)
- Icon Composer: https://developer.apple.com/icon-composer/
- Xcode 27 release notes (Icon Composer 2.0): https://developer.apple.com/documentation/xcode-release-notes/xcode-27-release-notes
- Every behaviour above without a link was observed on hosted runners on 2026-12-07 (Xcode 26.6 and 27.1).
